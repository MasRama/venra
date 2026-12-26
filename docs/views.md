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
| `@for item in items` | Repeats. `@empty` starts the part shown when there are no items |
| `@if ready`, `@elseif other`, `@else` | Any Blood condition, including `@if name is .Some(n)` |
| `@let total = items.len` | Names a value |
| `@wrap app.layout.shell("Title")` | Calls a view with the HTML up to `@end` as its last argument |
| `@end` | Closes any of these |

A line of text that starts with `@` begins with `&#64;` instead.

## Values

| Write | Meaning |
| --- | --- |
| `{{ note.title }}` | Any Blood expression: text, a number, an `Option` or another view |
| `disabled?="{{ locked }}"` | The attribute is there only when the condition holds |
| `{{-- note --}}` | A note that visitors do not see |

Call another view as a value: `{{ row(note) }}`. An `Option` without a value shows nothing.

To show your own type, implement `venra.Shown` for it.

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

`venra.page_with(404, html)` answers with another status, and `c.go_to("/notes")` sends the browser to another page. `c.viewer()` returns the account with its permissions for `@if me.may("notes.manage")`. Hiding a button protects nothing: the route it calls needs its own rule.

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
| `data-number` on an input | Sends a number. `type="number"` does so already |
| `name="tags[]"` | Sends a list |

A checkbox without a `value` sends `true` or `false`. A form with `enctype="multipart/form-data"` sends files.

## Live parts

```html
<section id="notes" data-live="notes.changed">
```

When the application calls `venra.publish("notes.changed")`, every open page fetches itself again and replaces this part. It needs an `id` and one or more topics, separated by spaces. A part in which someone is typing waits until they leave the field.
