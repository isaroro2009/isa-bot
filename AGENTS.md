<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- The authenticated root opens with a streaming-style IsaHaven catalog; the existing chat becomes visible through its dedicated action so tool and conversation logic stay isolated.
- Use the project-owned official mascot for catalog and face; derive chat illustrations and layered animation assets from it to preserve identity without cross-project references.
- Assign the ten chat illustrations by creation order independently of pin sorting; keep mascot movement and expression state isolated in FloatingIsaBot so dragging never changes chat state.
- Route PRO purchases through a hosted payment-provider checkout link (today Wompi) so the app never collects or processes card details.
- Keep browser navigation isolated in IsaBrowser beside the mounted chat; open Google externally because its framing restrictions cannot be bypassed.
- Catalog visibility follows the explicit dashboard state, not message content, so returning home preserves conversations.
- Keep the public virtual library separate from chat and reuse the existing device-local PDF gallery to avoid duplicating saved documents.
- Render uploaded PDFs through a lazily loaded canvas viewer; validate MIME, size and file signatures on the server before retaining certificate originals.
- Google sign-in uses the managed OAuth helper with a public callback; access-key sign-in remains an independent alternative.
- Certificate analysis uses a server-only streamed Responses call with strict verdict schema so failed evaluations never masquerade as successful validation.
- Reject outdated optimized dependency requests in development so hot reloads cannot mix React hook and renderer module generations.
