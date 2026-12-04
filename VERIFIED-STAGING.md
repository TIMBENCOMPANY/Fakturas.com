# FAKTURAS Verified staging record

## Scope and evidence · 4 December 2026

The existing Supabase project `fakturas-rebuild-preview` hosted the database drill. Before staging it contained one existing Auth identity and zero workspaces, documents and storage objects. The drill created two synthetic identities and workspaces. It used role-scoped SQL sessions with distinct Auth subject claims. It did not sign users into GoTrue. The public frontend was not deployed.

| Check | Observed result |
| --- | --- |
| Issuer approval | The first invoice had no seal. After a synthetic reviewer decision, the same representative received a seal for the matching business. After issuer revocation, a subsequent invoice had no seal. Ordinary authenticated users had no reviewer or revocation grant. |
| PDF and QR | Rendered the issued invoice locally, rasterized it and decoded the exact fragment containing the hosted capability. The preview renderer role registered the completed PDF digest. The lookup role returned a match. Appending bytes changed the digest and returned a mismatch. |
| Tenant and privacy | The second subject could see neither the first tenant’s invoice nor its capability or correction history. The anonymous role could not read the private schema or call the lookup RPC. The recipient result disclosed status only. A 30-per-minute synthetic client exhausted its allowance on request 31. |
| Accounting and corrections | A €100 item with a 10% discount and 20% VAT issued at €108.00. A full credit appeared in the correction history and a second full credit was refused. |
| Reports and revocation | Submitting the same fraud category twice created one report. The record remained valid until explicit revocation. Credit-note revocation and issuer-wide revocation each changed the recipient result to revoked. |
| Cleanup | Deleted only the two guarded test workspaces and identities. Their evidence references disappeared and the former capability returned unavailable. The original Auth identity remained. The schema is staged. |

The five-language verifier uses the canonical production hostname in its QR. While public verification is disabled, test the fragment against a controlled local or staging origin. Opening a printed QR on the production website is outside this drill. The preview API authenticator has no lookup or renderer role membership. A future signed HTTP test must use separate short-lived credentials and two genuine test-user sessions.

Supabase Security Advisor returned no error-level findings in preview. Its warnings about executable security-definer routines still require review whenever tenant policies change. Direct privilege checks on all seven trust RPCs confirmed that the anonymous role could execute none. Workspace members could execute only the tenant-scoped history and capability reads. The lookup role could run admission and verification. The renderer role could only register a PDF digest.

## Recovery finding

Exported only the synthetic identity IDs, memberships, workspaces, issued documents, audit events, issuer review, seals, registered digest, credit link and report. Restored into a fresh local PGlite PostgreSQL instance running the repository migrations. An AES-256-GCM round trip rejected altered ciphertext. Recovered snapshot hashes, the original PDF digest comparison, the credited invoice, revoked credit note, audit count, report deduplication and tenant visibility were verified. Original PDF bytes were generated locally. This drill did not restore a Storage object or an offsite backup.

The snapshot preceded issuer revocation. Replaying that later revocation changed the restored result to revoked. **Keep verification offline after restore until an independently retained journal of revocations and erasures has been replayed and its latest checkpoint reconciled.** Restore with application triggers disabled inside the isolated restore transaction so workspace creation cannot manufacture new audit entries. Re-enable triggers before integrity and role tests. Independently retain usable recovery keys, original PDF objects and evidence-vault backups. Test an offsite retrieval into a separate Supabase stack, including Auth, Storage permissions, credential rotation and incident-owner sign-off before activation.

## Proposed KYB operating and retention rules

These are proposed operating limits pending approval by the operator and jurisdictional reviewers. They are not statutory retention periods.

| Record | Access and disposition |
| --- | --- |
| Evidence intake | Collect the minimum registry and delegation evidence needed. Use an encrypted private case vault with reviewer MFA, separation from applicants and logged access. Maintain an opaque case reference in the workspace database. Record reviewer identity, decision, source, date, jurisdiction, authority scope and expiry. Do not accept documents by ordinary email or include them in telemetry. |
| Abandoned or rejected submissions | Proposed purge 30 days after closure or the end of an appeal. Queue a deletion receipt. Apply a documented hold for a dispute only when authorized. |
| Approved evidence | Proposed purge of raw identity images within 30 days of the decision unless the applicable legal basis requires longer. Keep the minimal decision and evidence provenance through its validity. Recheck on authority or registry changes and before expiry. Set the post-expiry retention period per market before accepting evidence. |
| Fraud and revocation | Triage fixed-category reports under restricted access. Record the investigator, reason and decision in the case vault. Preserve the revocation event and restore checkpoint as long as the related document can be verified. Review open holds every 90 days. Limit access to the independent incident owner and delegated reviewers. |
| Erasure and backups | Apply the approved schedule to vault, database, exports, logs and backup rotation. Suppress expired or erased records after restoration. Document exceptions, release dates and purge verification. Adopt market-specific invoice retention separately from raw KYB retention. |

The privacy owner must approve the purpose, legal basis, disclosure, access process, deletion schedule and hold exceptions before collection. GDPR Article 5 supplies the data minimization and storage limitation principles for the EU assessment. [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng)

## Market and provider acceptance

The [country matrix and primary sources](INVOICE-TRUST.md) cover France, Germany, Spain, the UK and Saudi Arabia. For each launch market, approve the taxpayer segment, document type, required fields, correction rules, retention and effective dates. Validate representative invoice and credit-note files against the applicable schema and business rules. Where clearance, routing or reporting is mandatory, reconcile acceptance, rejection and retry receipts in the relevant authority or provider sandbox.

The European Commission VIES test service returned valid for synthetic DE 100 and invalid for synthetic DE 200. Local tests covered negative, unsupported and unavailable outcomes. A live outage must route to retry or manual review. A VIES result addresses intra-EU VAT registration at the time of enquiry. It supplies no independent evidence of signing authority, payment or the tax treatment of a transaction. [European Commission VIES guidance](https://europa.eu/youreurope/business/finance-and-tax/vat/check-vat-number-vies/index_en.htm)

No project, paid branch, PITR subscription, provider contract or Vercel build was created. The organization API confirmed the Free plan. Incremental Supabase, Vercel and provider charges for this drill were $0. Offsite storage, KYB services and country-specific e-invoicing transport require a separate scope and quote before procurement.
