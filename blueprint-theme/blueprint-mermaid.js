(() => {
    const moduleUrl =
        'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';
    const darkMode = window.matchMedia('(prefers-color-scheme: dark)');
    let mermaid;
    let rendering;

    const getDiagrams = () => [
        ...document.querySelectorAll('pre.mermaid'),
    ];

    const getThemeVariables = () => {
        if (darkMode.matches) {
            return {
                background: '#0d1217',
                primaryColor: '#172746',
                primaryTextColor: '#e9eef2',
                primaryBorderColor: '#52616b',
                secondaryColor: '#131a21',
                secondaryTextColor: '#e9eef2',
                secondaryBorderColor: '#29343d',
                tertiaryColor: '#111820',
                tertiaryTextColor: '#e9eef2',
                lineColor: '#6f9dff',
                textColor: '#e9eef2',
                clusterBkg: '#131a21',
                clusterBorder: '#29343d',
                noteBkgColor: '#2b2110',
                noteBorderColor: '#f0b85c',
                noteTextColor: '#e9eef2',
                edgeLabelBackground: '#0d1217',
                fontFamily:
                    'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
            };
        }

        return {
            background: '#f6f7f3',
            primaryColor: '#e9f0ff',
            primaryTextColor: '#17212b',
            primaryBorderColor: '#9eaaa8',
            secondaryColor: '#ffffff',
            secondaryTextColor: '#17212b',
            secondaryBorderColor: '#d7dddc',
            tertiaryColor: '#f6f7f3',
            tertiaryTextColor: '#17212b',
            lineColor: '#155eef',
            textColor: '#17212b',
            clusterBkg: '#ffffff',
            clusterBorder: '#d7dddc',
            noteBkgColor: '#fff4df',
            noteBorderColor: '#9a5b00',
            noteTextColor: '#17212b',
            edgeLabelBackground: '#f6f7f3',
            fontFamily:
                'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        };
    };

    const render = async () => {
        const diagrams = getDiagrams();

        if (!diagrams.length) {
            return;
        }

        for (const diagram of diagrams) {
            if (!diagram.dataset.blueprintSource) {
                diagram.dataset.blueprintSource = diagram.textContent.trim();
            }

            diagram.textContent = diagram.dataset.blueprintSource;
            diagram.removeAttribute('data-processed');
            diagram.setAttribute('aria-live', 'polite');
        }

        mermaid.initialize({
            startOnLoad: false,
            securityLevel: 'strict',
            theme: 'base',
            themeVariables: getThemeVariables(),
            flowchart: {
                curve: 'basis',
                htmlLabels: true,
                useMaxWidth: true,
            },
        });

        await mermaid.run({
            nodes: diagrams,
            suppressErrors: false,
        });

        for (const diagram of diagrams) {
            if (diagram.parentElement.classList.contains('diagram-scroll')) {
                const svg = diagram.querySelector('svg');
                if (svg) {
                    diagram.style.setProperty(
                        '--diagram-natural-width',
                        `${Math.ceil(svg.viewBox.baseVal.width)}px`,
                    );
                }
            }
        }
    };

    const queueRender = () => {
        if (rendering) {
            rendering = rendering.finally(render);
            return rendering;
        }

        rendering = render();
        return rendering;
    };

    const reportError = (error) => {
        console.error('[Blueprint Mermaid] Failed to render diagrams.', error);
    };

    import(moduleUrl)
        .then((module) => {
            mermaid = module.default;
            darkMode.addEventListener('change', () => {
                queueRender().catch(reportError);
            });
            return queueRender();
        })
        .catch(reportError);
})();
