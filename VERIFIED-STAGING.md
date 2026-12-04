# FAKTURAS Verified staging record

## Freeze decision · 5 December 2026

Verified is frozen for activation review. The freeze covers the trust migration, recipient verifier, encrypted private archive and archive links. Keep the production trust flag disabled. Reopening the module or promoting traffic requires owner approval. The staging database remains available without synthetic accounts or archived files.

| Final check | Evidence and limits |
| --- | --- |
| Hosted issuer and recipient | Two temporary users signed in through preview GoTrue using passwords. The issuer issued a reviewed invoice. The other tenant could neither read it nor obtain its verification capability. A raster scan decoded the actual QR. The recipient used that fragment through a temporary preview HTTPS RPC restricted to that user and fixture, running as the lookup role. The original digest matched, a different digest failed, revocation returned revoked, and erasure returned unavailable. The probe and both identities were removed. The printed QR still targets production. A dedicated hosted web verifier has not been provisioned or tested. |
| Original PDF recovery | Downloaded the original 21,152 bytes from private preview Storage, encrypted them locally, removed the local original and deleted the hosted object. An uncached request confirmed absence. Altered ciphertext failed authentication. Restored the archived bytes to hosted Storage, downloaded them, compared their SHA-256 and parsed the PDF. A second user was denied access. The recovery copy and key were local to the exercise. |
| Revocation and erasure replay | Restored a pre-revocation synthetic checkpoint into a fresh local PostgreSQL test instance. Before replay its seal still matched. Replaying the recorded hosted revocation and workspace erasure changed the result to revoked, then unavailable. Replaying both again left the document unavailable and preserved the independent workspace. The journal was captured during this drill. Independently retained backups, keys and journal checkpoints remain untested. |
| Cache regression | A previously authorized raw Storage URL served the deleted plaintext from its edge cache even with explicit private/no-store headers. New Verified archives now contain AES-256-GCM ciphertext bound to the workspace and object path. The member and share handlers fetch a fresh upstream URL for every request and return private, non-cacheable PDF responses. Ten-minute share grants are authenticated, encrypted and bound to the specific ciphertext. Using real preview Storage and the actual handlers locally, the identical member URL and identical share URL both returned 404 after deletion. Recreating the same path restored owner access but did not revive the old share. An outsider remained denied. A stale raw provider response could contain only ciphertext for the new format. Previously downloaded PDF copies remain in the recipient’s possession. |

### Activation requirements and budget

The completed drill used the existing Free project. Incremental spend was **$0**. No Vercel deployment, paid provider or production setting was involved. The following are planning assumptions, before tax. No purchase is authorized.

| Outstanding requirement | Cost assumption |
| --- | --- |
| Dedicated verifier origin, credentials and archive key | Budget 1–2 engineering days for the isolated HTTPS origin, routing, short-lived lookup and renderer credentials, monitoring and a printed-QR browser acceptance test. Provision a server-only 32-byte random key as 64 hexadecimal characters in `FAKTURAS_ARCHIVE_KEY`, distinct per environment. Design key escrow and rotation with re-encryption before retiring any key. Inventory and migrate any legacy plaintext archives and expire old signed URLs before activation. A deployment within existing free quotas may have $0 incremental hosting cost. |
| Independently administered recovery | Budget 1–3 engineering days for separate storage and key custody, an independently retained revocation/erasure journal, and a witnessed restore into a clean stack. Keep reads disabled until the journal checkpoint and erased-object inventory reconcile. As a storage-only illustration, 100 GB-month on R2 Standard with 10 GB-month of available free allowance costs about $1.35/month at $0.015/GB-month. Operations, retention copies, monitoring and key management may add costs. [Cloudflare R2 rates](https://developers.cloudflare.com/r2/pricing/) |
| KYB and representative authority | Approve reviewer access, registry and delegation evidence, appeals, retention and deletion rules before onboarding a real issuer. A published benchmark is €9 per company report, or €90 for ten single reports. Separately budget 20–45 minutes of reviewer time per routine case and obtain quotes for identity checks, local registry extracts and escalations. Coverage and authority evidence must be assessed country by country. [Provider pricing and scope](https://getsonar.report/) |
| Legal and tax acceptance | Start with one market. An illustrative budget of 4–12 hours at an assumed €150–€300/hour gives €600–€3,600 per market for initial legal and tax review. Obtain written quotes for representative checks, privacy disclosures, retention, correction rules and any required electronic submission. Platform onboarding, transmission fees and subsequent implementation are additional. [Country requirements and official sources](INVOICE-TRUST.md) |

The previous staging record below describes the earlier database-only boundary. The final checks above supersede it for hosted sign-in, original PDF retrieval and erasure replay.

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
