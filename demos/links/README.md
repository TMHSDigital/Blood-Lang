# links

A small web service that remembers links under short names. You describe the API once, as a `service`, and Blood writes the router and a client from it.

This one is a package of its own, because it uses Blood's `http` package. `blood pkg fetch` downloads it and checks it against `package.lock`:

```sh
cd demos/links
blood pkg fetch
blood test
blood run
```

Then, in a second terminal:

```sh
curl localhost:8080/links -d '{"name":"blood","url":"https://blood-lang.org"}'
curl localhost:8080/links/blood
curl localhost:8080/links
```

It answers on your own computer only, and forgets everything when you stop it with Ctrl-C.

## Worth a look

**The API is a service like any other.** Compare this with `Greeter` in lesson 5. The attributes add a method and a path, and everything else you know already:

```blood
@derive(http.Api)
pub service Links {
    @http.get(path: "/links")
    fn list() -> Vec<Link>

    @http.get(path: "/links/{name}")
    fn get(name: str) -> Link fails { std.NotFound }

    @http.post(path: "/links", status: 201)
    @http.body(link)
    fn add(link: Link) -> Link fails { Rejected }
}
```

**Errors become status codes in one place.** `add` fails with a `Rejected`, and this decides what a browser sees:

```blood
impl http.Status for Rejected {
    fn status(e: Self) -> u16 {
        match e {
            .NameTaken => 409,
            .BadName => 422,
            .BadUrl => 422,
        }
    }
}
```

**The tests start no server.** `Loopback` hands requests straight to the app, so they go through the real routes and the real JSON without opening a port:

```blood
test "a link can be added and read back" {
    provide { Links.Memory, Links.Http.App, http.Call.Loopback } {
        let api = Links.Http.Client { base: "http://local" }
        assert api.add(blood_site())? == blood_site()
        assert api.get("blood")? == blood_site()
        assert api.list()? == [blood_site()]
    }
}
```

**Downloaded code gets only what you grant.** `package.blood` lists what `http` may use, and what each package behind it may use:

```blood
        Grant { via: ["http", "tls"], caps: [.Fs] },
```

If an update started wanting more than that, `blood check` would refuse it.

## Try it

- Add `DELETE /links/{name}`, starting from the `service`.
- Write a `Links.File` layer that keeps the links in a JSON file. The `todo` demo has most of what you need, and `main` only changes in one word.
