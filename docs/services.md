# Other services

An application often has to ask another one for something: to take a payment, send a message or write a text. `venra.call_service` sends one request and returns the text of the answer:

```blood
let answer = venra.call_service(venra.ServiceCall {
    method: .Post,
    url: "https://api.example.com/messages",
    headers: [("Authorization", "Bearer $key")],
    body: (move j).done(),
})?
```

| Field | Meaning |
| --- | --- |
| `method` | `.Get` unless you say otherwise |
| `url` | With `https://`. During development also `http://` and servers on this machine |
| `headers` | Pairs of a name and a value |
| `body` | Sent as JSON, unless `headers` names another `Content-Type` |
| `timeout_ms` | How long the whole call may take, 15 seconds unless you say otherwise |

It fails with `venra.Trouble` when the service cannot be reached, takes too long, or answers with a status outside 200 to 299. The message names the address without its query, the status and the beginning of the answer, but never a header, so keys sent in one stay out of the log.

## In a job

Another service can be slow or down, so ask it in a [job](../README.md#jobs-and-mail) and not while a visitor waits. The answer to the visitor goes out at once, and a call that fails is tried again after 1, 5, 25 and 125 minutes.

This feature sends a message when someone asks for it:

```blood
namespace app.greetings

priv fn send(phone: str) needs { venra.Runtime, http.Call } fails { venra.Trouble } {
    let key = venra.Runtime.env("MESSAGES_KEY") ?? { fail venra.trouble("Set MESSAGES_KEY to send messages") }
    let j = venra.Json.object()
    j.text("to", phone)
    j.text("text", "Welcome!")
    let _ = venra.call_service(venra.ServiceCall {
        method: .Post,
        url: "https://api.example.com/messages",
        headers: [("Authorization", "Bearer $key")],
        body: (move j).done(),
    })?
}

pub layer Greetings: venra.Feature needs { venra.Feature, venra.Runtime, sql.Db, http.Call } {
    fn declare(mut app: venra.App) {
        venra.Feature.declare(mut app)
        app.begin("greetings")
        app.job("send")
        app.post("/api/greetings", "greet", .SignedIn)
    }
    fn handle(mut c: venra.Ctx) -> venra.Answer fails { venra.Refusal, venra.Trouble, sql.Error } {
        if c.feature != "greetings" { return venra.Feature.handle(mut c)? }
        let form = c.input()
        let phone = form.text("phone", venra.TextRule { min: 8, min_message: "Enter a phone number", max: 20 })
        form.check()?
        venra.enqueue("greetings/send", phone)?
        venra.done_plain("The message is on its way")
    }
    fn work(feature: str, job: str, data: str) fails { venra.Trouble, sql.Error } {
        if feature != "greetings" { return venra.Feature.work(feature, job, data)? }
        send(data)?
    }
    ..
}
```

A job can run twice, such as when the program ends halfway. If the service takes an idempotency key, send one that you made before `venra.enqueue` and put in the job's data.

To read an answer, describe the part you need and decode it:

```blood
@derive(std.Json)
priv struct Receipt { id: str }

let receipt = std.json.decode<Receipt>(answer) ?? { fail venra.trouble("The bank sent no receipt") }
```

## In a test

Tests never reach the network. `http.Client.Stub` stands in for every service, and says what you tell it to:

```blood
namespace app.greetings

test "a greeting is sent with the key" {
    provide {
        std.sys.Host,
        sql.sqlite.Memory,
        http.SseHub.Memory(http.SseHubConfig {}),
        venra.Runtime.Live(venra.test_config(), venra.Vars.parse("MESSAGES_KEY=secret\n")),
        venra.Feature.Base,
        venra.Auth(.Closed),
        http.Client.Stub(http.ClientStubConfig.empty()),
        http.Call.FromClient,
        Greetings,
    } {
        venra.try_out()?
        http.ClientStubCtrl.on_post("/messages", 200, "{}")
        let member = venra.account_with("Member", [])?
        assert member.send(.Post, "/api/greetings", "{\"phone\":\"08123456789\"}")?.status == 200
        assert venra.run_jobs()? == 1
        assert http.ClientStubCtrl.requests()[0].headers.get("authorization") == .Some("Bearer secret")
    }
}
```

`venra.run_jobs` does every job that is due and returns how many there were.

## Applications from before 0.3

New applications can call services right away. In an older one, add three lines to `src/main.blood`, below `venra.Runtime.Live(config, vars)`:

```blood
http.DnsLookup,
http.Client.Reactor(venra.client_options(config)),
http.Call.FromClient,
```

For an answer that arrives in pieces, or one that is not text, use `http.Call` of Blood itself; `blood show http.Call` explains it.
