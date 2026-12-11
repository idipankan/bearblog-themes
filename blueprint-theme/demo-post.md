title: Tracing a request from edge to worker
meta_description: A Blueprint theme demonstration using flows, Mermaid, code, steps, callouts, and tables
tags: demo, blueprint, technical
discoverable: false
___

<!-- markdownlint-disable-file -->

A technical walkthrough should make the system visible before it asks the reader
to inspect every line of code. This demo uses the Blueprint components to trace
one request from the client to durable storage.

<div class="flow wide" aria-label="Request processing flow">
<span>Client</span>
<span>Edge gateway</span>
<span>Event queue</span>
<span>Worker</span>
</div>

## Start with the smallest request

The first useful artifact is a request that is small enough to understand and
specific enough to reproduce. The `request_id` below becomes the trace key for
every later boundary.

<pre class="terminal"><code>$ curl -X POST http://localhost:8080/events \
  -H 'content-type: application/json' \
  -d '{"event":"build.completed","build":42}'

HTTP/1.1 202 Accepted
x-request-id: req_0192f6a
</code></pre>

<div class="callout tip">
<p><strong>Tip</strong></p>
<p>Preserve the request id in logs, queue metadata, and the final job record.</p>
</div>

## Draw the path

Mermaid works when `blueprint-mermaid.js` is installed in Footer Directives. The
script follows the reader's light or dark system preference.

<figure class="diagram wide">
<pre class="mermaid">
flowchart LR
  A[Client request] --> B{Valid event?}
  B -->|Yes| C[Enqueue job]
  B -->|No| D[Reject request]
  C --> E[Worker]
  E --> F[(Event store)]
</pre>
<figcaption>Figure 1: The request path and its durable boundary</figcaption>
</figure>

## Trace each boundary

<ol class="steps">
<li>
<strong>Validate the event envelope</strong>
<p>Reject unknown versions before queueing work.</p>
</li>
<li>
<strong>Attach trace metadata</strong>
<p>Copy the request id from the HTTP header into the message metadata.</p>
</li>
<li>
<strong>Process and acknowledge</strong>
<p>Acknowledge the message only after the durable write succeeds.</p>
</li>
</ol>

```python
async def handle(message):
    request_id = message.headers["request_id"]
    await save_event(message.body, request_id)
    message.ack()
```

<details>
<summary>Show the observed trace</summary>
<pre><code>edge   req_0192f6a  accepted  4ms
queue  req_0192f6a  enqueued  2ms
worker req_0192f6a  saved     31ms
</code></pre>
</details>

## Verify the invariant

The system is only complete when each boundary preserves the same identity and
durability guarantees.

| Boundary | Invariant | Result |
|----------|-----------|--------|
| Gateway | One request id | `202` |
| Queue | At-least-once delivery | Preserved |
| Worker | Durable before acknowledge | Verified |

<div class="callout warning">
<p><strong>Warning</strong></p>
<p>A successful response from the gateway does not prove that the worker has completed the job.</p>
</div>

The next useful step is to inject a duplicate delivery and prove that the
`request_id` prevents a second write.
