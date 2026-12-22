# Bihar Board Study — Netlify Package (with OTP)

This package replaces the old zip. It includes:
- Class 10/12 subjects with free sample questions and answers in English
- Packs: Rs.49 / Rs.99 / Rs.99 / Rs.149 with Razorpay payment
- Student accounts: MSG91 OTP on the mobile number, then password setup,
  then login with number + password
- Accounts and purchased packs are saved on the server (Netlify Blobs),
  so the same login works on another phone
- Owner Admin is never visible to students — orders, students and revenue
  appear only after owner login

## Steps to go live

1. Open your old site on Netlify, go to **Deploys**, and drag this whole
   zip in. Do not upload index.html alone, or the OTP and payment
   functions will not work.
2. In **Site configuration, Environment variables**, add these 6 settings:

   | Name | Where to get it |
   |---|---|
   | `RAZORPAY_KEY_ID` | Razorpay dashboard, Settings, API Keys |
   | `RAZORPAY_KEY_SECRET` | Razorpay dashboard, Settings, API Keys |
   | `MSG91_AUTH_KEY` | MSG91, Authkey |
   | `MSG91_TEMPLATE_ID` | MSG91, OTP, Templates (the template ID, not the widget ID) |
   | `OWNER_MOBILE` | The owner's own 10-digit mobile number |
   | `OWNER_PASSWORD` | The owner's own password (for admin login) |

   Never send secret values in chat. Enter them only in Netlify
   Environment variables.
3. After adding the settings, click **Trigger deploy** so the website
   picks up the new settings.
4. Open the website and test: create a new account (the OTP should
   arrive), log in, and buy a pack. Owner Admin appears when you log in
   with the owner number and password.

## Please note

- The Razorpay key is currently a **test key**, so no real money will
  arrive. When the account is activated, replace it with the live key in
  Environment variables and deploy again.
- MSG91 must have SMS balance, otherwise the OTP will not be sent.
- If you forget the owner password, change `OWNER_PASSWORD` on Netlify
  and deploy again.
