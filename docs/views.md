# Views

A view is a function that returns HTML. Views are written in `.venra` files: HTML with values, conditions and loops.

```html
@view page(me: venra.Viewer, notes: [Note])
@wrap app.layout.shell("Notes", me)
<h1>Notes</h1>
<ul>
  @for note in notes
  <li><a href="/notes/{{ note.id }}">{{ note.title }}</a></li>
  @empty
  <li>Nothing here yet</li>
  @end
</ul>
@end
@end
```

The [VS Code extension](../editors/vscode) adds colours, folding and snippets for these files.

A route answers with it:

```blood
"page" => venra.page(page(c.viewer()?, notes()?)),
```

`src/notes.venra` becomes `src/notes.venra.blood`, ordinary Blood in the namespace `app.notes`. The compiler checks it with the rest of the program, so a misspelled field stops the build and the message names the line of the template:

```
no `titel` field on app.notes.Note: did you mean `title`?
...
venra_out1.put(note.titel) // src/notes.venra:6
```

`venra dev` updates that code, builds and restarts after every change, and reloads the browser. `venra views` only updates the code. Commit both files; `venra views --check` fails when they differ, which is useful in CI.

## Directives

A directive stands alone on its line.

| Directive | Meaning |
| --- | --- |
| `@view name(value: str)` | A view for this namespace |
| `@pub view name(value: str)` | A view that other namespaces may call |
| `@for item in items` | Repeats. `@for i, item in items` also counts from 0. `@empty` starts the part shown when there are no items |
| `@if ready`, `@elseif other`, `@else` | Any Blood condition, including `@if name is .Some(n)` |
| `@match state`, `@case .Open` | Shows the case that fits. The compiler refuses a match that forgets one |
| `@let total = items.len` | Names a value |
| `@wrap app.layout.shell("Title")` | Calls a view with the HTML up to `@end` as its last argument |
| `@state`, `@computed`, `@fn` | Directly above an element: something the browser keeps for it. See [States](#states) |
| `@field title "Title"` | Puts a label and a place for errors around an input. See [Fields](#fields) |
| `@slot actions` | Inside `@wrap`: fills the slot `actions` of that view |
| `@end` | Closes any of these. A `@case` ends at the next one |

A line of text that starts with `@` begins with `&#64;` instead.

Every tag must close in the block that opened it. `venra views` refuses a `<div>` that stays open, an `</a>` too many and `<div/>`, and names the line. Tags such as `<li>` and `<p>`, which HTML closes itself, may stay open.

## Slots

A layout receives the HTML inside `@wrap` as its last argument. For more places, name them after `with`:

```html
@pub view shell(title: str, body: view.Html) with actions
<header>
  <h1>{{ title }}</h1>
  @if !slots.actions.is_empty()
  <div class="actions">{{ slots.actions }}</div>
  @end
</header>
<main>{{ body }}</main>
@end
```

```html
@wrap app.layout.shell("Notes")
@slot actions
<a href="/notes/new">New note</a>
@end
<p>Everything outside a slot is the body.</p>
@end
```

A slot may stay empty. A name the layout does not have stops the build.

## Values

| Write | Meaning |
| --- | --- |
| `{{ note.title }}` | Any Blood expression: text, a number, an `Option` or another view |
| `disabled?="{{ locked }}"` | The attribute is there only when the condition holds |
| `title?="{{ note.hint }}"` | For an `Option`: the attribute is left out when there is no value |
| `{{ view.when(done, "done") }}` | The text when the condition holds, otherwise nothing. Fits in `class` and in `name?=` |
| `{{ view.moment(note.created_at) }}` | Milliseconds as a `<time>`, shown in the visitor's time zone and language |
| `{{ view.day(ms) }}`, `{{ view.clock(ms) }}`, `{{ view.ago(ms) }}` | The same with the day only, the time only, or how long ago it was |
| `{{ view.qr(text) }}` | A QR code as SVG, for up to 412 bytes. `view.qr_image(text)` gives an address for `<img src>` |
| `{{-- note --}}` | A note that visitors do not see |

Call another view as a value: `{{ row(note) }}`. An `Option` without a value shows nothing.

To show your own type, implement `view.Shown` for it.

## States

What only one visitor sees, such as an open menu, a filter or a list that is not saved yet, is a state. `@state` stands directly above the element that holds it:

```html
@state open = false
<div on:keydown.escape="{{ open = false }}" on:click.outside="{{ open = false }}">
  <button type="button" aria-expanded="{{ open }}" on:click="{{ open = !open }}">Menu</button>
  <ul hidden?="{{ !open }}">..</ul>
</div>
```

Every `{{ }}` inside that element that names the state follows it, in text and in attributes. There is nothing to import and no script to write. The server fills in the first value, so the page is right before any script runs, and the same expression then runs in the browser. The compiler checks it like all other code: a misspelled state or a number where text belongs stops the build with the line of the template.

```html
@state find = ""
<section>
  <input type="search" bind="{{ find }}" aria-label="Find a city">
  @for city in cities
  <p hidden?="{{ !view.finds(city.name, find) }}">{{ city.name }}</p>
  @end
</section>
```

| Write | Meaning |
| --- | --- |
| `@state open = false, count = 2` | A state is `true` or `false`, a whole number, text, a struct with `@derive(std.Json)`, or a list of these. It may start from any value of the server: `@state name: str = note.title` |
| `@computed left = tasks.len()` | A value that follows from states and is worked out again when they change |
| `@fn add(title: str)` .. `@end` | Steps with a name, for events to call |
| `on:click="{{ open = !open; count = count + 1 }}"` | Steps for when something happens: `click`, `dblclick`, `input`, `change`, `submit`, `reset`, `keydown`, `keyup`, `focusin`, `focusout`, `pointerdown`, `pointerup`, `pointerenter` or `pointerleave` |
| `on:keydown.escape` | Only for that key: `enter`, `escape`, `space`, `tab`, `up`, `down`, `left`, `right`, `home`, `end` or `backspace` |
| `on:click.outside` | A click anywhere but in this element |
| `bind="{{ find }}"` | On an input, select or textarea: the field and the state follow each other. Also for a field of an item: `bind="{{ task.done }}"` |

`@state`, `@computed` and `@fn` may stand above the same element, in the order they use each other.

### Lists and conditions

`@for`, `@if`, `@elseif`, `@else` and `@empty` run in the browser when they name a state:

```html
@state tasks: Vec<Task> = given.to_vec(), title = "", next = 1
@computed left = tasks.filter({ t => !t.done }).len()
@fn add()
  if title.trim().is_empty() { return }
  tasks.push(Task { id: next, title: title.trim(), done: false })
  next = next + 1
  title = ""
@end
<section>
  <form on:submit="{{ add() }}"><input bind="{{ title }}" aria-label="New task"></form>
  <ul>
    @for i, task in tasks
    <li>
      <input type="checkbox" bind="{{ task.done }}" aria-label="Done">
      {{ task.title }}
      <button type="button" on:click="{{ tasks.remove(i) }}">Remove</button>
    </li>
    @empty
    <li>Nothing to do</li>
    @end
  </ul>
  <p>{{ left }} left</p>
</section>
```

- The server shows the first items itself, so the list is there before any script runs.
- One element stands in a live `@for`. Each row may have states of its own, above that element.
- Rows are recognised by the field `id` of their item, if it has one, so a row keeps its field and focus when others come and go.
- Items of a filtered list are still those of the state behind it, and may be changed.
- An `<option>` in a live `@for` shows its text with `label="{{ .. }}"`.

A list of the browser is gone with the page. To keep it, put it in a form: `<input type="hidden" name="titles[]" value="{{ task.title }}">` in the loop.

### What a live value can use

- `!`, `&&`, `||`, `==`, `!=`, `<`, `>`, `<=`, `>=`, `+`, `-`, `*` and `if a { b } else { c }`;
- text such as `"$count left"`, and `.contains`, `.starts_with`, `.ends_with`, `.trim`, `.len` and `.is_empty` on text;
- `.contains`, `.len`, `.is_empty`, `.filter`, `.any`, `.all` and `.map` on lists, such as `tasks.any({ t => t.done })`;
- `view.when(open, "open")` and `view.finds(text, wanted)`, which ignores case;
- names and fields of the server, such as `city.name`. For anything else, name the value with `@let` above `@state`.

A step sets a state or one of its fields (`task.done = true`), changes a list with `.push(x)`, `.remove(i)` or `.clear()`, calls a `@fn`, or is an `if`. A `@fn` may also `return` early, take an item by its number (`tasks[i].done = true`) and make a struct, with every field named. It cannot call the server; a form does that.

`@let`, `@match` and views called with `{{ row(x) }}` run on the server and cannot follow a state. Whatever a live `@if` hides is still in the page, so a visitor who looks can find it. Leave out what they may not see with an `@if` on a value of the server.

A state survives updates of its [live part](#live-parts), and starts anew only when the server sends another first value. An element that repeats in a `@for` of the server needs an `id` for that. A state ends with its page; what should outlast it belongs in the address or the database. `style` and scripts never follow a state, and in an address only a part of it can, as in `/notes/{{ task.id }}`.

## Safety

`{{ }}` escapes what it shows, and the place decides how:

- In text and in quoted attributes, HTML characters become entities.
- At the start of an address, such as `href="{{ url }}"`, anything other than `http`, `https`, `mailto`, `tel` or a path becomes `#`.
- Later in an address, such as `/notes/{{ id }}`, the value is percent-encoded, so it stays one part of the address.
- In `<script>`, `<style>`, `style`, `srcdoc`, `onclick` and the like, comments and unquoted attributes, a value does not compile. Put it in a `data-` attribute and read it from there.

`view.trusted_html(text)` shows HTML as it is. Never pass it anything a visitor wrote. For an address that came from a query, `venra.local_path` returns `/` unless it leads to a path in this application.

## Pages

A route outside `/api/` is a page. When the rule of a page refuses a visitor:

- someone who is not signed in, or still has a temporary password, goes to `/sign-in?next=<page>` and returns afterwards;
- everyone else sees the page from `problem(status, message)` in `src/pages.blood`.

`venra.page_with(404, html)` answers with another status, and `c.go_to("/notes")` sends the browser to another page. `c.viewer()` returns the account with its permissions for `@if me.may("notes.manage")`. `c.zone()` is how many minutes the visitor's clock is ahead of UTC, for grouping by day.

Hiding a button protects nothing: the route it calls needs its own rule.

## Forms

The layout loads `/venra.js`, a small script that is part of the framework. It sends any form whose `action` starts with `/api/` as JSON, with CSRF protection. These forms need JavaScript. Any other `method="post"` form is sent by the browser itself, and has to bring the token in a field, up to 64 KB in all: `<input type="hidden" name="csrf_token" value="{{ csrf }}">`, with `c.csrf` from the route.

```html
<form action="/api/notes" method="post" data-then="/notes">
  <label>Title <input name="title" required></label>
  <p data-error="title" role="alert"></p>
  <button>Add</button>
  <p data-error role="alert"></p>
</form>
```

| Attribute | Meaning |
| --- | --- |
| `data-method="delete"` | The method, when it is not `post` |
| `data-confirm="Delete it?"` | Asks first |
| `data-then="/notes"` | Where to go afterwards. Without it, the form is emptied and the page's live parts are updated |
| `data-then-<name>="/other"` | Goes there instead when the answer's `<name>` is `true` |
| `data-error="title"` | Shows what is wrong with that field |
| `data-error` | Shows everything else that is wrong |
| `data-notice` | Shows the message of a successful answer. Outside a form it serves the whole page, also after `data-then` |
| `data-match="password"` on an input | Must equal the field `password`. It is not sent |
| `data-autosubmit` on an input | Sends the form as soon as the value changes. With [`data-into`](#without-a-page-load) also while typing |
| `data-reveal="codes"` | Hides the form afterwards and shows the element with the id `codes`, filled with the answer |
| `data-editing="/api/notes/7/editing"` | Tells that address with `PUT` that someone has the form open, and with `DELETE` when they leave. See `venra.start_editing` |
| `data-number` on an input | Sends a number. `type="number"` does so already |
| `name="tags[]"` | Sends a list |

In a part that `data-reveal` names, `data-value="secret"` shows `secret` from the answer, and `data-each="codes"` repeats its first child for each item of the list `codes`:

```html
<div id="codes" hidden>
  <img data-value="qr" alt="QR code">
  <ol data-each="recoveryCodes"><li></li></ol>
</div>
```

A checkbox without a `value` sends `true` or `false`. A form with `enctype="multipart/form-data"` sends files. The other fields go with them, and `c.input()` reads them as usual.

### Fields

`@field` writes what every input needs, so its name stands there once:

```html
<form action="/api/notes" method="post" data-then="/notes">
  @field title "Title"
  <input value="{{ note.title }}" required>
  <p class="hint">Shown in the list.</p>
  @end
  <button>Add</button>
</form>
```

Each `input`, `select` and `textarea` in it without a `name` gets `name="title"`, and `id="title"` unless it has an id. The label is any Blood expression. How a field looks is up to the application: `@field` calls the view `field` in `src/layout.venra`, which new applications have.

```html
@pub view field(name: str, label: str, body: view.Html)
<div class="field">
  <label for="{{ name }}">{{ label }}</label>
{{ body }}
  <p data-error="{{ name }}" role="alert"></p>
</div>
@end
```

A view with more parameters gets them after the label: `@field title "Title", wide`. An application from before `@field` gets the view with its next `venra make feature`, or when you add it. Write a checkbox, a list such as `tags[]`, or a second field with the same name on one page by hand.

### Misspelled names

The compiler cannot see that `data-error="titel"` belongs to no field, because a page is put together from several views and features. So the application reads each page before it sends it, during development and in tests. A name that leads nowhere is answered with an error that lists the names there are:

```
data-error="titel": its form has no field with this name. There are: title, body
data-live="note.changed": no feature declares this topic. There are: notes.changed
action="/api/nots": no feature declares the route POST /api/nots
```

It also tells when two elements have the id that a label names. It checks `data-error` and `data-match` against the fields of their form, `data-into` and `data-reveal` against the ids of the page, `data-live` against the topics, and `action` and `data-editing` against the routes with their method. A `GET` form is left alone. In production nothing is checked and no page is refused.

A test that opens a page finds these mistakes, so open every page in one. The features whose routes and topics the page names have to be in its `provide`.

## Live parts

```html
<section id="notes" data-live="notes.changed">
```

When the application calls `venra.publish("notes.changed")`, every open page fetches itself again and brings this part up to date. It needs an `id` and one or more topics, separated by spaces.

Only what differs is touched. The rest keeps its focus, scroll position and animations, and a field someone is typing in keeps its text. Give repeated elements an `id`, such as `<li id="note-{{ note.id }}">`, so that each one is recognised when others come and go. `data-key` does the same for an element that should not have an `id`.

Only the page someone looks at is connected. A page in another tab, or one opened again with the back button, catches up when it is shown.

A form with an `id` and `data-live` is merged with what others save:

```html
<form id="note" action="/api/notes/{{ note.id }}" method="post" data-method="put" data-live="notes.changed">
  <input type="hidden" name="revision" value="{{ note.revision }}" data-number>
  <label>Title <input name="title" value="{{ note.title }}"></label>
  <p data-error="title" role="alert"></p>
  <button>Save</button>
  <p data-error role="alert"></p>
</form>
```

- Fields the visitor has not touched follow what others save.
- Where both changed a field, the form shows the other value in `[data-conflict]` and asks which to keep. It cannot be sent until they choose.
- An answer with the code `STALE_REVISION`, from `venra.stale`, does the same for a form that was sent too late.

The script adds a few words to a page. `<html data-say-keep-mine="Punyaku saja">` replaces one; the names are `broken`, `offline`, `match`, `theirs`, `empty`, `use-theirs`, `keep-mine`, `choose`, `merged`, `followed`, `gone` and `ended`.

## Without a page load

`data-into` on a link or a search form names the parts that follow the new address, separated by spaces. The rest of the page stays, the address changes, and the back button works:

```html
<form id="find" action="/notes" data-into="notes find">
  <input name="search" type="search" value="{{ search }}" data-autosubmit>
</form>
<section id="notes">
  ..
  <a href="/notes?page=2" data-into="notes">Next</a>
</section>
```

The server answers with the whole page as always, so the route needs nothing extra, the address can be shared, and everything works without JavaScript too. With `data-autosubmit` the search follows the typing. While a part waits for its answer it carries `aria-busy="true"`.

After each update the script sends the event `venra:update` on `document`, for scripts of your own that follow the page.
