-- Applied as migration restrict_rls_trigger_execution.
-- This function is used by a database event trigger, not a public RPC endpoint.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
