# RAJIH — Egyptian Criminal Procedure source correction proposal
**Status: proposal only; no legal data, migration, or production changes.**  
Source: PR #90, read-only corpus inspection and official index evidence. The reviewing Egyptian lawyer must verify the exact Gazette editions and transitional provisions before publication.

| Record | Observed state | Proposed after legal approval |
| --- | --- | --- |
| Law 174/2025 | Published, 551 chunks, publication date 2025-11-12; recorded effective_from 2026-10-01; missing official source URL | Preserve original text/version and chunk identities. Verify exact original Gazette publication and amendment. Change commencement metadata to 2027-10-01 with verified source provenance and amendment relation. Do not apply to 2026-12-25. |
| Law 160/2026 | No published matching source | Obtain complete official issue 39 bis (B), 2026-09-30. Verify Art. 1 amendment of Law 174 commencement, own effective date 2026-10-01, any transitional rules. Ingest as distinct versioned source with authoritative URL and exact article text. |
| Law 150/1950 | No published matching source | Obtain official text and amendment history applicable on 2026-12-25, including Arts. 30, 34, 35, 40. Record versions and effective intervals, verify supersession/transitional provisions; do not infer exact end date for every provision from commencement alone. |

## Source references
- [Amiri Press official indexed amendment](https://www.alamiria.com/Sec/TashTxt?id=Aalg37zxdcU%3D) — official indexed Art. 1 indicates 2027-10-01 commencement; obtain complete Gazette before legal approval.
- [Gazette record 39 bis (B), 2026-09-30](https://dspace.id.com.eg/items/097a75c4-11e2-4972-907a-6df5558350b8) — full issue requires access.
- [Original Law 174/2025 Gazette edition mirror](https://manshurat.org/sites/default/files/qnwn_ljrt_ljnyy_rqm_174_lsn_2025.pdf) — verify against official edition.
- [Consolidated Law 150/1950 reference](https://manshurat.org/node/14676) — secondary working reference; not a substitute for official version history.

## Review and implementation gates
1. Lawyer compares full publication and amendments, confirms commencement, repeal and transitional regime, and exact legal clauses. For the fictional incident, distinguish law in force at the event date from future law; no categorical finding given absent facts.
2. Prepare a bounded change receipt with exact existing document/source IDs, versions, old/new values, selected official URLs, source hashes, and impact on citations. Preserve original text and source/version history; no deletion or overwriting unrelated records. Review a dry-run diff and verify no customer data, roles, configuration, Auth or secrets affected.
3. Only after separate owner approval apply the reviewed change to the existing legal corpus. Read back exact rows, article text, citations and counts. Verify non-test published visibility; no unreviewed content is promoted.
4. Re-test the same fictional case text and reviewed Arabic PDF. Acceptance requires Law 150/1950 version applicable on 2026-12-25, Law 160/2026 amendment and deferred Law 174/2025, exact articles and all applicable conditions, missing evidence and qualified conclusion; cite sources and audit timing/provider without private data. If unavailable, explicitly abstain; do not represent library excerpts as legal analysis.
