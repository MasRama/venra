<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg">
    <img src="docs/brand/logo.svg" alt="Venra" height="56">
  </picture>
</h1>

A web framework in [Blood](https://github.com/anomalyco/blood): accounts, roles, HTML views, live updates and SQLite in one program.

![Roles in the example application](docs/roles.png)

> [!WARNING]
> Experimental. Blood is pre-alpha and its cryptography is unaudited, so do not use Venra for real accounts.

## Start an application

You need Linux, Blood 0.0.23, Clang 16 or newer and lld. Build the `venra` command and put it on `PATH`:

```sh
git clone https://github.com/MasRama/venra
cd venra
blood pkg fetch
blood build cli.main.main -o ~/.local/bin/venra
```

Then:

```sh
venra new shop
cd shop
venra make accounts
venra make feature products name price:number status:draft/ready notes:long:optional
blood run app.main -- setup
venra dev
```

No Node, no bundler. `venra dev` builds, runs and reloads the browser after every change.

`venra new` writes an application that has the framework as a dependency, on the same release as the command. `--framework <git address>@<tag or commit>` picks another version. `make accounts` writes the pages where administrators add people, give them roles and decide what each role allows. `make feature` writes a working feature you then edit: a table, two permissions, pages to find, add, change and delete items, an API and a test. Open pages follow along, and when two people change the same item, their changes are merged. Fields are `text`, `long`, `number`, `yes-no`, `date`, `email`, `image`, a choice such as `draft/ready`, or an item of another feature: `category:categories` gives products a category to choose, and `seller:users` a person. A category that still has products cannot be deleted. `photo:image` takes a picture, stores it upright, smaller and without the place it was taken, and deletes it with its item. `venra doctor` checks code, views, settings, database and frontend.

A new application also has an `AGENTS.md`, so that a coding agent knows the commands, the rules and where Blood differs from other languages.

## A feature

A feature is a layer. It declares what it adds and answers its own routes:

```blood
pub layer Notes: venra.Feature needs { venra.Feature, venra.Runtime, sql.Db } {
    fn declare(mut app: venra.App) {
        venra.Feature.declare(mut app)
        app.begin("notes")
        app.permission("notes", "view", "View Notes")
        app.get("/api/notes", "list", .Permission { slug: "notes.view" })
    }
    fn handle(mut c: venra.Ctx) -> venra.Answer fails { venra.Refusal, venra.Trouble, sql.Error } {
        if c.feature != "notes" { return venra.Feature.handle(mut c)? }
        venra.done("OK", "[]")
    }
    ..
}
```

A route without an access rule does not compile. A rule that names an undeclared permission stops the application at start.

| Declare | What it does |
| --- | --- |
| `app.get`, `post`, `put`, `patch`, `delete` | A route and who may call it: `.Public`, `.SignedIn`, `.Permission`, `.PermissionOrSelf`, `.Administrator` |
| `app.permission`, `app.role` | Permissions and roles, stored at start |
| `app.migration` | A database change, applied once and in order |
| `app.topic` | A live update signal, sent with `venra.publish` |
| `app.activity` | An action for the activity log, sent with `c.report` |
| `app.task` | Upkeep on an interval, run by `maintain` |
| `app.job` | Work after the answer, put in line with `venra.enqueue` and done by `work` |
| `app.sign_in_page` | Where visitors who have to sign in are sent, `/sign-in` unless you say otherwise |
| `app.header` | A header of every answer, in place of the framework's own, such as a `Content-Security-Policy`. `c.header` does so for one answer |

`GET` routes run side by side on `WORKERS` tasks (4), each reading the database on its own; other routes run one at a time. `RouteOptions { sensitive, heavy, stream, pieces, cross_site, max_body }` adds the strict rate limit, a worker task, a live stream, an answer in pieces, requests from elsewhere (for an API with keys of its own) or a larger body. A route with `pieces` calls `c.open(200, "text/event-stream")`, then `c.write(text)` as often as it likes, such as while an AI is still answering; `false` means the visitor has left. `c.input()` reads and checks the fields of JSON or a plain HTML form; `c.upload(name)` reads a file, and `c.form_text(name)` a text field next to it. `venra.keep_picture`, `show_picture` and `drop_picture` store, show and delete a picture under `STORAGE_DIR`; there is no storage at another service such as S3. `c.bearer()` is the key of an API request, and `venra.with_key(key)` sends one in a test. After another service such as Google has told who a visitor is, `venra.sign_in_as(mut c, id)` signs the account in.

Before a route runs, the framework has applied rate limits, CSRF, the session, the temporary password rule and the body limit.

### Jobs and mail

`venra.enqueue("reports/build", data)` puts a declared job in line in the database, so it survives a restart. One that fails is tried again after 1, 5, 25 and 125 minutes; after the fifth time it stays with its error, and `doctor` tells.

`venra.call_service(venra.ServiceCall { url, headers, body })` asks another service, such as one for payments or messages. In a job, a failed call is tried again too. [How to talk to other services](docs/services.md).

`venra.send_mail(venra.Mail { to, subject, text })` puts a message in line. It is sent with `curl` to the server in `MAIL_URL`; without one, it goes to the log during development. With `html`, a view can be a message too. A sign-in lasts a day, or 30 days with "Remember me". People who forgot their password get a link by mail, on the pages every new application has.

## Views

Pages are written in `.venra` files, HTML with Blood in it:

```html
@view page(me: venra.Viewer, notes: [Note])
@wrap app.layout.shell("Notes", me)
<ul id="notes" data-live="notes.changed">
  @for note in notes
  <li><a href="/notes/{{ note.id }}">{{ note.title }}</a></li>
  @empty
  <li>Nothing here yet</li>
  @end
</ul>
@end
@end
```

Views become Blood code, so a misspelled field stops the build with the line of the template. Names only the finished page can tell, such as the field of a message, a live topic or the route of a form, are checked when a page opens during development and in tests. Values are escaped for the place they stand in; where they could become a script, they do not compile. A small built-in script sends forms and updates the `data-live` parts of open pages. [How views work](docs/views.md). For colours and snippets in VS Code, install the [extension](editors/vscode).

### Instead of Vue or React

| You want | In a view |
| --- | --- |
| Menus, tabs, filters, counters | `@state open = false` and `on:click="{{ open = !open }}"`, checked by the compiler and right before any script runs |
| Lists people edit before they save | `@state tasks: Vec<Task> = ..` with `@for`, `@if`, `@computed` and `@fn` in the browser |
| Lists that change while people look | `data-live="notes.changed"`. Only the rows that differ are touched |
| Search and pages without a page load | `data-into="list"` on the form or link |
| Forms with errors, conflicts and uploads | An ordinary `<form>` |

There is one program and one set of types, no API to write for your own pages, no `node_modules`, and one script of about 13 kB, compressed, for every page.

Choose Vue or React when the work itself happens in the browser: a drawing or document editor, dragging things around, use without a connection, or a component library you want from npm. An application can serve such a frontend too: put its build in `web/`.

## Tests

`venra.try_out()` prepares an application in memory. Requests then take the real way through router, checks and features:

```blood
venra.try_out()?
let reader = venra.account_with("Reader", ["notes.view"])?
assert reader.get("/api/notes")?.status == 200
assert venra.visitor().get("/api/notes")?.status == 401
```

## The example application

`app` has accounts, roles, an activity log, avatars, two-factor sign-in and session management, with every page written in `.venra`. Two people can edit the same account: changes merge, and where both changed a field, the second one chooses.

```sh
cd app
blood run app.main -- setup
blood run app.main
```

Settings are in `app/.env.example`. The program also knows `migrate`, `backup`, `routes`, `doctor` and `help`.

## Venra and Nara

Venra began as a rewrite of [Nara](https://github.com/MasRama/nara), a TypeScript application kit. The API is the same: `tests/parity.sh` sends the same 170 requests to both, in development and in production, and CI fails when an answer differs.

Measured on one 12-core laptop with 64 connections (the time to start is from version 0.1.0):

| | Nara on Node | Venra |
| --- | ---: | ---: |
| Home page | 7,040 req/s | 80,100 req/s |
| Signed-in account | 2,911 req/s | 23,600 req/s |
| 10 of 101 users | 2,492 req/s | 17,000 req/s |
| Activity log | 2,913 req/s | 13,100 req/s |
| Sign in | 76 req/s | 84 req/s |
| Memory after load | 159 MB | 29.2 MB |
| Start | 195 ms | 18 ms |

`tests/bench.sh` repeats the measurement. Venra differs from Nara in these ways:

- A Nara database does not open in Venra.
- Avatars without transparency are stored as JPEG instead of WebP.
- Logs go to standard output only.
- A forgotten password can be replaced through a link by mail.
- The server listens on IPv4 only.
- A fault that Blood cannot catch, such as an index out of bounds, ends the whole program. Run it under a supervisor.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Venra is under the [MIT License](LICENSE).
