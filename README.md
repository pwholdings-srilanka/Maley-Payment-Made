# Payments Made
Open public/payments-made.html locally for a marked sample. It is independent of Zoho.
Upload only the three files inside public beside voucher.html. The address is https://voucher.pwholdings.lk/payments-made.html. For cPanel Git deployment check DEPLOYPATH first. If using the existing Expense repository, merge the copy task into its deployment config instead of overwriting it.
In each organization create a Payments Made details button (Execute a function). Paste the zoho script body. Match vendorpayment to the payment Map name displayed by Zoho. Keep organization unchanged. The heading uses name or organization_name. No separate site per company.
Test company, currency, vendor, amount and bills before printing. Fields depend on the supplied Map. No API lookup. Do not share voucher URLs as Base64 is readable. Disable browser print headers and footers.
