# Product brief

A short document for anyone who wants the business picture: who Sonora serves, how it could make money, and what to measure. Everything under "Hypotheses" is untested and should be validated with real users.

## Vision
Make good voice-over accessible to anyone with text, at a price and speed that does not need a studio or a subscription they cannot afford.

## Users and jobs to be done

| User | Job to be done | What matters to them |
|---|---|---|
| Solo creator | Narrate videos and shorts quickly | Speed, natural sound, simple download |
| Educator or course author | Turn lessons into audio | Long text support, consistent voice, low price |
| Accessibility-minded site owner | Let visitors listen to content | Reliable API, easy embed |
| Developer or startup | Add speech to an app | Clear docs, predictable pricing |
| Small business | Audio for explainers and prompts | No learning curve |

## Positioning
Not "better than the market leader". Instead: **fast to first result, fair price, and focused on a specific audience**. Candidate niches to test: creators who work in under-served languages, educators, or teams that need a self-hosted or private option.

## Pricing hypotheses (to test)
- Free: a small daily character allowance
- Creator: low monthly price, higher limits, saved projects
- API: pay per character
- Team: seats plus shared usage

Cost drivers are compute seconds and storage. Serverless hosting that scales to zero keeps idle cost near zero, so the free tier can be sustained by a small share of paying users.

## What to measure
1. Visitors who press Generate (activation)
2. Characters generated per user per week (engagement)
3. Share of users who return within 7 days (retention)
4. Cost per generated minute versus revenue per generated minute (margin)
5. Free-to-paid conversion once plans exist

## Next steps to a paid launch
1. Interview 10 to 15 people in one target niche and learn their real workflow
2. Add accounts and saved history
3. Add usage metering and Stripe billing
4. Publish Terms of Service, Privacy Policy and an acceptable-use policy
5. Move the backend to paid hosting with an uptime target
6. Launch to one community, learn, then widen

## Risks
- Quality gap against established paid tools
- Model and hosting terms change, so keep the inference layer swappable
- Misuse of synthetic voice, so keep consent and content rules strict
- Low willingness to pay in a crowded market, so validate the niche before building more
