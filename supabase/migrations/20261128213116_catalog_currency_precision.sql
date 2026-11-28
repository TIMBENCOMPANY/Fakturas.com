create function private.currency_precision(code text) returns integer
language sql immutable parallel safe security invoker set search_path='' as $$
 select case
 when code='JPY' then 0
 when code in ('KWD','BHD','TND') then 3
 when code in ('USD','EUR','GBP','CAD','AUD','CHF','AED','SAR','TRY','INR','MAD','SEK','NOK','PLN','MXN','BRL','CNY') then 2
 end
$$;
alter table public.products add constraint product_currency_price
check(private.currency_precision(currency) is not null and
 unit_price=round(unit_price,private.currency_precision(currency)) and
 unit_price*power(10::numeric,private.currency_precision(currency))<=999999999999);
alter table public.workspaces add constraint workspace_supported_currency
check(private.currency_precision(currency) is not null);
