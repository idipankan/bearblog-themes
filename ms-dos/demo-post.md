title: Booting a local packet lab
meta_description: An MS-DOS theme demonstration with terminal code, tables, links, and retro media
tags: demo, ms-dos, terminal
discoverable: false
___

<!-- markdownlint-disable-file -->

The machine is ready. The display is blue, the cursor is waiting, and the first
packet is about to leave the local interface.

## System inventory

Use this short checklist before starting a lab:

* Confirm the network adapter name
* Record the local address
* Start one controlled listener
* Capture only the traffic needed for the test

> A repeatable test is more useful than a dramatic screenshot.

## Initialize the listener

```bash
ipconfig
python -m http.server 8080 --bind 127.0.0.1
```

The inline value `127.0.0.1` identifies the loopback interface. The theme's code
surface adds the DOS prompt, phosphor text, and horizontal scrolling
automatically.

```python
from http.server import HTTPServer, SimpleHTTPRequestHandler

server = HTTPServer(("127.0.0.1", 8080), SimpleHTTPRequestHandler)
print("Listening on 127.0.0.1:8080")
server.serve_forever()
```

## Read the trace

| Time | Source | Destination | State |
|------|--------|-------------|-------|
| `00:00:01` | `127.0.0.1:53114` | `127.0.0.1:8080` | Connected |
| `00:00:01` | Client | Server | `GET /` |
| `00:00:02` | Server | Client | `200 OK` |

---

Hover over the diagnostic image to trigger the CRT magnification treatment.

![A close view of electronic components](https://picsum.photos/id/0/1200/720)

## Program output

The output below demonstrates nested emphasis, inline code, and a normal link:

* **Expected**: The listener returns `200 OK`
* **Observed**: The response body is available
* **Reference**: [HTTP status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status)

<button type="button">EXECUTE TEST</button>

When the lab is complete, stop the listener with `Ctrl+C` and archive only the
trace and command used to reproduce the result.
