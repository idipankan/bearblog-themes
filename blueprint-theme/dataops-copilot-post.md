title: Building a DataOps Agent with Microsoft Foundry
meta_description: A data platform copilot built within the Microsoft ecosystem, prioritizing accuracy and ensuring that it is securely governed.
___

<!-- markdownlint-disable-file -->

In a previous engagement of mine, I was working as part of a core data platform team. This team was responsible for developing, maintaining and supporting the platform operations behind the company's next-generation data-driven systems. While the platform itself was Azure based, there were multiple vendor platforms (such as databases, observability, etc.) operating either on top of Azure or on the sidelines. Beyond that, incremental upgrades to platform features meant that the documentation volume grew over time and so did the need to link together different threads across the platform, to unlock value cases.

As adoption grows, a natural consequence is burgeoning questions related to support, debugging potential issues and ensuring timely responses. This ensures a positive user experience as a platform consumer. Conversely, this puts a direct strain on the capacity of the primary dev team. This gives rise to a perfect case for an agentic copilot that can support the platform team as an extension of it, replying to user queries, investigating potential issues, and possibly even resolving some.

In this blog, I'll demonstrate how such a data platform copilot can be built within the Microsoft ecosystem, prioritizing accuracy and ensuring that it is securely governed.

## Building a DataOps Agent

In this demonstration, I will try to replicate a data platform agent. Any self-service data platform usually has good documentation coverage, which could be in the form of Wiki (.md), PDFs and presentations (PPTX). These are unstructured corpus of context that sit around and are mostly 'static' - they do change over time - but for all we care, it is what data engineers would call a 'batch' job.

Then comes the more dynamic component of live pipeline runs. A platform team can have several pipelines running at any given point in time. For the agent to know their statuses, there must exist an exchange mechanism - ideally REST APIs - that expose such information from the orchestrator systems.

Given any query, our DataOps agent should be able to analyze and parse the intent, come back with grounded answers based on available knowledge corpus; and reason over live pipeline statuses and metadata to infer potential problems. Provided below is the proposed component diagram and how they're linked together.

<figure class="diagram wide diagram-scroll" tabindex="0" role="group" aria-label="DataOps architecture. Scroll horizontally on small screens to read the diagram.">
<pre class="mermaid">
flowchart TB
  engineer["Data Engineer / Client"]
  subgraph foundry["Microsoft Foundry Project"]
    agent["Hosted Agent: dataops-copilot-agent&lt;br/&gt;Model: gpt-5-mini"]
    toolbox["Foundry Toolbox / Foundry IQ MCP&lt;br/&gt;knowledge_base_retrieve"]
    identity["Dedicated Agent Identity"]
    agent --> toolbox
    toolbox -.-> identity
  end
  subgraph knowledge["Foundry IQ + Azure AI Search"]
    kb["Knowledge Base"]
    source["Knowledge Source"]
    index["Search Index: primary retrieval"]
    kb --> source --> index
  end
  subgraph runtime["Azure Container Apps Runtime"]
    api["FastAPI Mock Ops API&lt;br/&gt;Read-only endpoints"]
    fixtures["Deterministic JSON Fixtures"]
    api --> fixtures
  end
  subgraph corpus["Knowledge Storage / Corpus"]
    blob["Blob Storage"]
    markdown["Markdown Corpus"]
    pdf["PDF Handbook"]
    pptx["PPTX Overview"]
    blob --> markdown &amp; pdf &amp; pptx
  end
  engineer -->|"Responses protocol"| agent
  toolbox -->|"MCP retrieval"| kb
  agent -->|"Read-only APIs"| api
  identity -.->|"Search Index Data Reader"| index
  markdown &amp; pdf &amp; pptx --> index
</pre>
<figcaption>Architecture redrawn from the original image. The dashed identity link indicates authorization, not a data flow. Foundry traces, evaluations, system instructions, tools, and least-privilege RBAC support observability and governance.</figcaption>
</figure>

<details>
<summary>View the original architecture image</summary>
<figure class="screenshot">
<a href="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/architecture_foundry_hosted_agent.webp" target="_blank" rel="noopener noreferrer">
<img src="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/architecture_foundry_hosted_agent.webp" width="1200" height="638" loading="lazy" decoding="async" alt="Original architecture showing the hosted agent, Foundry toolbox, dedicated identity, Azure AI Search knowledge base, read-only FastAPI tools, and document storage.">
</a>
<figcaption>Original component diagram. Select the image to open it at full resolution.</figcaption>
</figure>
</details>

## Setting up the Azure environment

I've created a dedicated resource group called `rg-hosted-agent-demo` within my subscription to build this. This includes an Azure AI Search, an Azure Storage account, Azure Container Apps and an Azure Container Registry (ACR). The Foundry resource was already created earlier for other experiments and is outside this resource group.

<figure class="screenshot wide">
<a href="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/azure-rg-setup.webp" target="_blank" rel="noopener noreferrer">
<img src="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/azure-rg-setup.webp" width="1200" height="600" loading="lazy" decoding="async" alt="Azure resource group rg-hosted-agent-demo listing the container app, Container Apps environment, Foundry IQ Azure AI Search, container registry, and storage account.">
</a>
<figcaption>Azure resources for the demonstration. Select the screenshot for full-size portal labels.</figcaption>
</figure>

To recreate a documentation base for the data platform, I synthetically generated a markdown file, a PDF and a presentation that talks about the platform features, guides, and reference models. These are uploaded in the storage account, to be later indexed by the Search service.

The live API exposes a set number of read-only (GET) endpoints that emulate pipeline statuses and dataset-related information. Shared below is the Swagger doc snapshot for the same.

<table>
<caption>Read-only endpoints transcribed from the Swagger screenshot.</caption>
<thead><tr><th scope="col">Method</th><th scope="col">Endpoint</th><th scope="col">Operation</th></tr></thead>
<tbody>
<tr><td>GET</td><td><code>/pipelines</code></td><td>List Pipelines</td></tr>
<tr><td>GET</td><td><code>/pipelines/{pipeline_name}/runs/latest</code></td><td>Latest Run</td></tr>
<tr><td>GET</td><td><code>/pipelines/{pipeline_name}/runs</code></td><td>Recent Runs</td></tr>
<tr><td>GET</td><td><code>/datasets</code></td><td>List Datasets</td></tr>
<tr><td>GET</td><td><code>/datasets/{dataset_name}</code></td><td>Dataset Detail</td></tr>
<tr><td>GET</td><td><code>/health</code></td><td>Health</td></tr>
</tbody>
</table>

<details>
<summary>View the Swagger documentation screenshot</summary>
<figure class="screenshot">
<a href="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/hosted_agent_api_endpoints.webp" target="_blank" rel="noopener noreferrer">
<img src="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/hosted_agent_api_endpoints.webp" width="1200" height="532" loading="lazy" decoding="async" alt="Contoso DataHub Mock Operations API Swagger documentation showing six GET endpoints for pipelines, datasets, and health.">
</a>
<figcaption>Original Swagger reference for the endpoint table.</figcaption>
</figure>
</details>

The final step is to configure the Azure AI Search. The documents are split into smaller, searchable sections, with titles and source information retained to make answers traceable. Semantic ranking helps surface the most relevant content, while a Foundry IQ knowledge base brings retrieval and answer synthesis together. The hosted agent accesses this knowledge base through a Foundry toolbox using MCP, with the agent providing secure, keyless authentication. This allows the copilot to ground its responses in project documentation rather than relying solely on the model’s general knowledge.

## Configuring Foundry and using the Microsoft Agent Framework

This is perhaps my favourite section! The Microsoft Foundry instance already has a base foundation model deployed - `gpt-5-mini` in my case. If you're starting up for the first time - you need to create a Foundry instance and a project within the Foundry. This gives you the project endpoint, which is essential to move ahead and use the Foundry service.

I used the Azure Developer CLI to initialize a boilerplate for the Microsoft Agent Framework setup. One command - `azd ai agent init` - is all it takes to structure a sample Foundry Hosted Agent codebase locally. Once the template is created, I define the core components:

```python
from agent_framework import Agent
from agent_framework.foundry import FoundryChatClient
from agent_framework_foundry_hosting import FoundryToolbox, ResponsesHostServer

credential = DefaultAzureCredential()
toolbox = FoundryToolbox(
    credential,
    name="dataops-knowledge-base",
)
client = FoundryChatClient(
    project_endpoint=os.environ["FOUNDRY_PROJECT_ENDPOINT"],
    model=os.environ["AZURE_AI_MODEL_DEPLOYMENT_NAME"],
    credential=credential,
)
agent = Agent(
    client=client,
    instructions=SYSTEM_INSTRUCTIONS,
    tools=[
        toolbox,
        get_latest_pipeline_run,
        get_dataset_metadata,
        get_recent_pipeline_runs,
    ],
    default_options={"store": False},
)
server = ResponsesHostServer(agent)
await server.run_async()
```

The tools comprise of the Foundry toolbox - essentially an MCP pointing to the Azure AI Search index, for agentic retrieval and synthesis of the platform documentation content. The other tools are simple Python calls from the API previously exposed. An interesting element here is that the knowledge base is called by the agent's own identity (yes!) instead of the project identity, thereby helping isolate the agent's actions from other components accessing the Search Index. This is defined in the `azure.yaml` file in the Agent Framework folder structure, and is also visible from the IAM panel in the Search service.

```yaml
knowledge-base-mcp:
    host: azure.ai.connection
    category: RemoteTool
    target: ${KB_MCP_ENDPOINT}
    authType: AgenticIdentity
    audience: https://search.azure.com
```

<figure class="screenshot wide">
<a href="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/agent-identity-hosted-agents.webp" target="_blank" rel="noopener noreferrer">
<img src="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/agent-identity-hosted-agents.webp" width="1200" height="530" loading="lazy" decoding="async" alt="Azure AI Search IAM role assignments showing the hosted agent service principal assigned the Search Index Data Reader role.">
</a>
<figcaption>The agent's service principal has the Search Index Data Reader role. Select the screenshot for the full IAM view.</figcaption>
</figure>

The agent, once locally developed, can then be deployed to Foundry with one command - `azd up`. This ensures all dependency chains are resolved, remote builds are done and the infrastructure needed to host the agent remotely on the Azure servers are all taken care of automatically.

This can be confirmed from the Foundry portal as well: our agent dataops-copilot-agent is live! Let's test it out with a query to see if it's working fine. I've pulled out a reference in one of the PDFs about Databricks support - attached snip below; I will ask the agent what ticket priority I should assign to a dataset that's in a degraded state.

<table>
<caption>Escalation rules transcribed from the pictured Databricks Job Timeout Runbook.</caption>
<thead><tr><th scope="col">Priority</th><th scope="col">Runbook condition</th></tr></thead>
<tbody>
<tr><th scope="row">P1</th><td>data unavailable for an external SLA or active customer impact.</td></tr>
<tr><th scope="row">P2</th><td>dataset degraded or approaching the SLA.</td></tr>
<tr><th scope="row">P3</th><td>isolated, retryable failure.</td></tr>
</tbody>
</table>

<details>
<summary>View the original Databricks runbook excerpt</summary>
<figure class="screenshot">
<a href="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/data-ownership-kb-hosted-agent-1.webp" target="_blank" rel="noopener noreferrer">
<img src="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/data-ownership-kb-hosted-agent-1.webp" width="797" height="660" loading="lazy" decoding="async" alt="Synthetic Databricks Job Timeout Runbook with triage steps, safe retry guidance, and P1, P2, and P3 escalation conditions.">
</a>
<figcaption>Source document for the priority rules, including the original triage and retry guidance.</figcaption>
</figure>
</details>

And here's the agent responding:

<figure class="screenshot wide">
<a href="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/hosted-agent-answering.webp" target="_blank" rel="noopener noreferrer">
<img src="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/hosted-agent-answering.webp" width="877" height="556" loading="lazy" decoding="async" alt="The agent assigns Priority 2 to a degraded dataset, cites the Databricks Job Timeout Runbook, explains when P1 applies, and lists immediate next actions.">
</a>
<figcaption>The agent identifies P2, cites the runbook, and distinguishes degradation from external-SLA or active-customer impact.</figcaption>
</figure>

## Evaluations and Performance Determination

Now that the agent is up and running, we need to perform some evaluations and test several performance metrics for the agent. These are typically evaluated as groundedness, relevance, task completion, tool selection, coherence and deflection rate. Microsoft Foundry makes it easy to perform evaluations on the agents it runs. The evaluation dataset is defined in the project as a JSONL file. Here's a sample:

```json
{
  "id": "E2E-03",
  "query": "Who owns finance_actuals and what is its SLA?",
  "ground_truth": "Call dataset metadata and report the owner and daily 07:00 UTC SLA.",
  "expected_key_facts": [
    "Finance Data Platform",
    "Daily delivery by 07:00 UTC"
  ],
  "expected_tool": "get_dataset_metadata",
  "source_documents": [
    "05-pipeline-sla-and-escalation.md",
    "06-data-ownership-and-catalog.md"
  ]
}
```

There are 20 such samples in the eval run that I've configured. Once an evaluation set runs using a judge model, the results are coherently presented. These can be made as recurring to ensure periodic testing of the agent for quality issues.

<dl class="metrics" aria-label="Results transcribed from the Foundry evaluation screenshot">
<div><dt>Groundedness</dt><dd>100%<small>14 / 14</small></dd></div>
<div><dt>Relevance</dt><dd>100%<small>20 / 20</small></dd></div>
<div><dt>Task completion</dt><dd>70%<small>14 / 20</small></dd></div>
<div><dt>Coherence</dt><dd>100%<small>20 / 20</small></dd></div>
<div><dt>Deflection rate</dt><dd>85%<small>17 / 20</small></dd></div>
<div><dt>Tool selection</dt><dd>N/A<small>Not scored in the screenshot</small></dd></div>
<div><dt>P50 latency</dt><dd>16.7 s</dd></div>
<div><dt>P95 latency</dt><dd>42.6 s</dd></div>
</dl>

The snapshot above retains the per-metric denominators from the screenshot: groundedness covers 14 scored cases, not all 20. These are results from this evaluation run, not production guarantees.

<details>
<summary>View the original Foundry evaluation dashboard</summary>
<figure class="screenshot">
<a href="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/hosted-agent-eval.webp" target="_blank" rel="noopener noreferrer">
<img src="https://bear-images.sfo2.cdn.digitaloceanspaces.com/db/hosted-agent-eval.webp" width="1200" height="604" loading="lazy" decoding="async" alt="Foundry evaluation dashboard with aggregate groundedness, relevance, task completion, coherence, deflection rate, latency, and per-query results.">
</a>
<figcaption>Original dashboard behind the metric cards. Select the screenshot to inspect individual evaluation rows.</figcaption>
</figure>
</details>

## Practical considerations and notes

The agent ecosystem is now well-setup: the agent itself is live on Foundry platform, the knowledge base for grounding will be periodically indexed by the Search Indexers, and tool calls will be made where appropriate. Monitoring the agent quality is ensured with evaluation results, which can also be automated. Traces can be collected with OpenTelemetry too and analyzed further.

<div class="callout warning">
<p>In production systems, however, there are a lot more integrations than the demonstration above. While this example only uses GET endpoints, some agents might need to make some updates (POST calls) - in which case the eval results have to be sacrosanct. Further, the concept of agentic identity should be leveraged as far as possible to comply with the Least Privilege model and also ensure effective isolation of the agent's actions from others.</p>
</div>

Once available on Foundry, the agent can be then be accessed by any tool simply by calling the Responses endpoint already pre-configured:

```python
from azure.identity import DefaultAzureCredential
from azure.ai.projects import AIProjectClient
from azure.ai.projects.models import VersionRefIndicator
with AIProjectClient(
        endpoint=endpoint,
        credential=credential,
        allow_preview=True,
    ) as project_client,

endpoint = "https://<foundry-resource>.services.ai.azure.com/api/projects/project1"
agent_name = "dataops-copilot-agent"
agent_version = "1"

try:
        # Create an OpenAI client bound to the agent endpoint
        openai_client = project_client.get_openai_client(agent_name=agent_name)

        # Call Responses API with the session for state continuity
        response = openai_client.responses.create(
            input="Hello, what can you help me with?",
            extra_body={
                "agent_session_id": session.agent_session_id,
            },
        )
        print(f"Response: {response.output_text}")
```
