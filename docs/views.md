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
| `@state open = false` | Directly above an element: something the browser keeps for it. See [States](#states) |
| `@slot actions` | Inside `@wrap`: fills the slot `actions` of that view |
| `@end` | Closes any of these. A `@case` ends at the next one |

A line of text that starts with `@` begins with `&#64;` instead.

Every tag must close in the block that opened it. `venra views` refuses a `<div>` that stays open, an `</a>` too many and `<div/>`, and names the line. Tags such as `<li>` and `<p>`, which HTML closes itself, may stay open.

## Slots

A layout receives the HTML inside `@wrap` as its last argument. For more places, name them after `with`:

```html
@pub view shell(title: str, body: venra.Html) with actions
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
| `{{ venra.when(done, "done") }}` | The text when the condition holds, otherwise nothing. Fits in `class` and in `name?=` |
| `{{ venra.moment(note.created_at) }}` | Milliseconds as a `<time>`, shown in the visitor's time zone and language |
| `{{ venra.day(ms) }}`, `{{ venra.clock(ms) }}`, `{{ venra.ago(ms) }}` | The same with the day only, the time only, or how long ago it was |
| `{{ venra.qr(text) }}` | A QR code as SVG, for up to 412 bytes. `venra.qr_image(text)` gives an address for `<img src>` |
| `{{-- note --}}` | A note that visitors do not see |

Call another view as a value: `{{ row(note) }}`. An `Option` without a value shows nothing.

To show your own type, implement `venra.Shown` for it.

## States

What only one visitor sees, such as an open menu, a chosen tab or a filter, is a state. `@state` stands directly above the element that holds it:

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
  <p hidden?="{{ !venra.finds(city.name, find) }}">{{ city.name }}</p>
  @end
</section>
```

| Write | Meaning |
| --- | --- |
| `@state open = false, count = 2` | A state is `true` or `false`, a whole number (`i64`) or text. It may start from any value of the server: `@state name: str = note.title` |
| `on:click="{{ open = !open; count = count + 1 }}"` | Sets states when something happens: `click`, `dblclick`, `input`, `change`, `submit`, `reset`, `keydown`, `keyup`, `focusin`, `focusout`, `pointerdown`, `pointerup`, `pointerenter` or `pointerleave` |
| `on:keydown.escape` | Only for that key: `enter`, `escape`, `space`, `tab`, `up`, `down`, `left`, `right`, `home`, `end` or `backspace` |
| `on:click.outside` | A click anywhere but in this element |
| `bind="{{ find }}"` | On an input, select or textarea: the field and the state follow each other |

A value that follows a state can use:

- `!`, `&&`, `||`, `==`, `!=`, `<`, `>`, `<=`, `>=`, `+`, `-`, `*` and `if a { b } else { c }`;
- text such as `"$count left"`, and `.contains`, `.starts_with`, `.ends_with`, `.trim` and `.len` on text;
- `venra.when(open, "open")` and `venra.finds(text, wanted)`, which ignores case;
- names and fields of the server, such as `city.name`. For anything else, name the value with `@let` above `@state`.

`@if`, `@for` and the other directives run on the server and cannot follow a state. Use `hidden?=`. What is hidden is still in the page, so leave out with `@if` what a visitor may not see.

A state survives updates of its [live part](#live-parts), and starts anew only when the server sends another first value. An element that repeats needs an `id` for that. A state ends with its page; what should outlast it belongs in the address or the database. Addresses, `style` and scripts never follow a state.

## Safety

`{{ }}` escapes what it shows, and the place decides how:

- In text and in quoted attributes, HTML characters become entities.
- At the start of an address, such as `href="{{ url }}"`, anything other than `http`, `https`, `mailto`, `tel` or a path becomes `#`.
- Later in an address, such as `/notes/{{ id }}`, the value is percent-encoded, so it stays one part of the address.
- In `<script>`, `<style>`, `style`, `srcdoc`, `onclick` and the like, comments and unquoted attributes, a value does not compile. Put it in a `data-` attribute and read it from there.

`venra.trusted_html(text)` shows HTML as it is. Never pass it anything a visitor wrote. For an address that came from a query, `venra.local_path` returns `/` unless it leads to a path in this application.

## Pages

A route outside `/api/` is a page. When the rule of a page refuses a visitor:

- someone who is not signed in, or still has a temporary password, goes to `/sign-in?next=<page>` and returns afterwards;
- everyone else sees the page from `problem(status, message)` in `src/pages.blood`.

`venra.page_with(404, html)` answers with another status, and `c.go_to("/notes")` sends the browser to another page. `c.viewer()` returns the account with its permissions for `@if me.may("notes.manage")`. `c.zone()` is how many minutes the visitor's clock is ahead of UTC, for grouping by day.

Hiding a button protects nothing: the route it calls needs its own rule.

## Forms

The layout loads `/venra.js`, a small script that is part of the framework. It sends any form whose `action` starts with `/api/` as JSON, with CSRF protection. These forms need JavaScript.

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

A checkbox without a `value` sends `true` or `false`. A form with `enctype="multipart/form-data"` sends files.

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
