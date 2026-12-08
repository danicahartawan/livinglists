const structuredRunOutput = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'Two concise sentences describing the genuinely new signal in this run.' },
    topStory: { type: 'string', description: 'Title of the most consequential result, or an empty string when none is consequential.' },
    topStoryUrl: { type: 'string', description: 'URL supporting topStory, or an empty string.' },
    sentiment: { type: 'string', description: 'Overall tone: positive, neutral, mixed, or negative.' },
    mentionType: { type: 'string', description: 'Dominant type: editorial, comparison, customer implementation, social, or other.' },
    notableQuote: { type: 'string', description: 'A short directly supported quote from the strongest result, or an empty string.' },
  },
};

export const MONITOR_DEFINITIONS = {
  mediaCoverage: {
    name: 'Exa — Media coverage',
    search: {
      query: 'Independent third-party news, editorial analysis, newsletters, podcasts, or interviews providing substantive coverage of Exa (exa.ai), the Exa Search API, Websets, Monitors, Decisions, Snapshot, or Exa executives. Prioritize material reporting and analysis over passing mentions, generic search-API listicles, scraped pricing pages, directories, and duplicated syndication.',
      numResults: 50,
      excludeDomains: ['exa.ai'],
      contents: { highlights: true },
    },
    trigger: { type: 'interval', period: '6h' },
    outputSchema: structuredRunOutput,
    metadata: { intent: 'press-editorial-coverage', listSlug: 'examediacoverage', configVersion: 2 },
  },
  customerStories: {
    name: 'Exa — Customer stories',
    search: {
      query: 'A real product, application, open-source project, tutorial, demo, or launch post that actually uses Exa or the Exa Search API. Prioritize first-person builder accounts and sources with implementation evidence such as code, architecture, workflow details, screenshots, or a working demo over generic directories, affiliate pages, pricing summaries, and API comparisons.',
      numResults: 25,
      excludeDomains: ['exa.ai'],
      contents: { highlights: true },
    },
    trigger: { type: 'interval', period: '1d' },
    outputSchema: structuredRunOutput,
    metadata: { intent: 'customer-implementation', listSlug: 'examcustomerstories', configVersion: 2 },
  },
};

