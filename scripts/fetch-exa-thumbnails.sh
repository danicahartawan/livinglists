#!/bin/zsh
set -euo pipefail

target="${0:A:h}/../demo/images"
mkdir -p "$target"

fetch() {
  local name="$1"
  local url="$2"
  [[ -s "$target/$name" ]] && return
  curl -L --fail --silent --show-error "https://image.thum.io/get/width/720/crop/460/noanimate/${url}" -o "$target/$name"
}

fetch exa-p-01.jpg https://www.aetherpoint.com/
fetch exa-p-02.jpg https://www.nicksloggett.com/
fetch exa-p-03.jpg https://andy.bigwhitebox.org/portfolio/
fetch exa-p-04.jpg https://www.sajalkumar.com/
fetch exa-p-05.jpg https://janum.co/
fetch exa-p-06.jpg https://www.sambitnayak.com/
fetch exa-m-01.jpg https://openai.com/index/introducing-gpt-6-3-astra/
fetch exa-m-02.jpg https://aistudio.google.com/docs/latest-model
fetch exa-m-03.jpg https://seed.bytedance.com/en/models
fetch exa-m-04.jpg https://seed.bytedance.com/en/seed2_1
fetch exa-m-05.jpg https://openai.com/index/introducing-gpt-6-2-astra-sol/
fetch exa-m-06.jpg https://www.qwencloud.com/news/qwen-3-8-max
fetch exa-d-01.jpg https://www.langchain.com/blog/langsmith-managed-agents
fetch exa-d-02.jpg https://vercel.com/blog/eve-is-now-generally-available
fetch exa-d-03.jpg https://www.builder.io/blog/builder-2-0
fetch exa-d-04.jpg https://genkit.dev/
fetch exa-d-05.jpg https://openai.com/index/introducing-agentkit/
fetch exa-d-06.jpg https://tanstack.com/ai/latest
fetch exa-f-01.jpg https://andrewchen.com/
fetch exa-f-02.jpg https://tomblomfield.com/
fetch exa-f-03.jpg https://joel.is/
fetch exa-f-04.jpg https://samanyougarg.com/
fetch exa-f-05.jpg https://byu-strategy.github.io/product-management/97-thought-leaders.html
fetch exa-f-06.jpg https://omarish.com/
fetch exa-b-01.jpg https://www.theinfatuation.com/san-francisco/guides/berkeley-restaurants
fetch exa-b-02.jpg https://www.berkeleyside.org/2026/12/09/best-breakfast-east-bay-tanzies-nosh-awards
fetch exa-b-03.jpg https://www.berkeleyside.org/2026/12/09/hot-pot-guide-east-bay-malatang-mongolian-shabu-ayce
fetch exa-b-04.jpg https://guide.michelin.com/us/en/california/berkeley/restaurants
fetch exa-b-05.jpg https://www.berkeleyside.org/2025/01/01/favorite-berkeley-restaurants
fetch exa-b-06.jpg https://sf.eater.com/dining-report/211223/iyasare-review
fetch exa-radar-01.jpg https://arxiv.org/abs/2612.13684v1
fetch exa-radar-02.jpg https://arxiv.org/abs/2612.01891
fetch exa-radar-03.jpg https://arxiv.org/abs/2611.12311v1
fetch exa-radar-04.jpg https://arxiv.org/abs/2611.41874
fetch exa-radar-05.jpg https://arxiv.org/html/2611.39870v1
fetch exa-radar-06.jpg https://doi.org/10.48550/arxiv.2610.09307
