# Exa Monitors API feedback from Living Lists

These are API-product improvements, separate from problems in Living Lists' original integration.

## Highest impact

1. **Warn when a run saturates `numResults`.** Return `resultsTruncated`, an estimated available count, or a saturation metric. A full batch currently looks the same as an exactly complete batch, so consumers cannot tune coverage from evidence.
2. **Add cursor-based reconciliation.** Support `GET /monitors/{id}/runs?after=<runId>` or a durable event cursor. Polling clients otherwise fetch overlapping history and implement their own checkpoint logic.
3. **Add webhook operations tooling.** Delivery logs, attempt status, response body/status, retries, replay, and a signed test delivery would make webhook integrations much easier to validate and repair.
4. **Allow signing-secret rotation.** `webhookSecret` is returned only once. Provide explicit rotation that invalidates the old secret after a controlled overlap, without recreating the monitor and losing its history.
5. **Return canonical identity.** Include Exa's canonical URL and a stable content/story fingerprint so consumers can deduplicate redirects, tracking URLs, syndicated copies, and the same story found by multiple monitors.

## Search and output quality

6. **Per-result structured extraction.** Current `outputSchema` structures the run-level `output.content`. Monitoring products also need relevance, mention type, sentiment, evidence, and quote fields attached to each result.
7. **Dry-run and volume estimates.** Let clients preview a query against recent history with expected results/run, domain distribution, and likely saturation before enabling a paid schedule.
8. **Explain deduplication decisions.** Expose whether a candidate was removed because of URL history, canonical equivalence, time filtering, or another rule.
9. **First-class intent filters.** Lightweight owned/earned media and substantial/passing-mention signals would reduce the amount of intent that has to be packed into the natural-language query.

## Scheduling and observability

10. **Scheduled anchor control.** Allow “every 6 hours starting at 00:00 UTC” rather than anchoring only to monitor creation time.
11. **Run health metrics.** Surface rolling failure rate, duration, result count, saturation, and last successful delivery on the monitor resource.
12. **Explicit overlap/cancellation events.** When a new run cancels a still-running run, deliver or record a machine-readable reason so dashboards do not interpret it as an unexplained failure.

## Documentation

13. Put the exact `Exa-Signature` grammar, timestamp tolerance, HMAC input bytes, encoding, replay protection, and complete payload examples in one canonical reference.
14. Document which JSON Schema features `outputSchema` accepts, how nullable/missing fields behave, and whether property ordering is stable.
15. Publish precise pricing and limits alongside the endpoint reference, including the cost effect of results above 10 and content extraction.

