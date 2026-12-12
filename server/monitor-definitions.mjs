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
      query: 'English-language independent reporting, editorial analysis, newsletters, podcasts, or interviews that make Exa, the Exa Search API, Websets, Monitors, Decisions, Snapshot, or an Exa executive a central subject. Require substantive reporting, original analysis, a direct interview, or concrete product evidence. Exclude passing mentions, generic search-API comparisons, scraped pricing pages, directories, press-release rewrites, duplicate syndication, and SEO summaries.',
      numResults: 50,
      excludeDomains: ['exa.ai'],
      contents: { highlights: true },
    },
    trigger: { type: 'interval', period: '6h' },
    outputSchema: structuredRunOutput,
    metadata: { intent: 'press-editorial-coverage', listSlug: 'examediacoverage', configVersion: 3 },
  },
  customerStories: {
    name: 'Exa — Customer stories',
    search: {
      query: 'English-language first-person evidence of a real product, application, open-source project, tutorial, demo, or launch that actually uses Exa or the Exa Search API. Require implementation evidence such as source code, architecture, API calls, workflow details, screenshots, or a working demo. Prioritize the builder’s own post or repository. Exclude generic directories, affiliate pages, pricing summaries, API comparisons, copied tutorials, and articles that only mention Exa.',
      numResults: 25,
      excludeDomains: ['exa.ai'],
      contents: { highlights: true },
    },
    trigger: { type: 'interval', period: '1d' },
    outputSchema: structuredRunOutput,
    metadata: { intent: 'customer-implementation', listSlug: 'examcustomerstories', configVersion: 3 },
  },
};

