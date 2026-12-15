# MRN Premier Realty & Construction

The website includes the Immersive Gallery homepage, sale and lease listings, property details, construction and renovation services, a project gallery, and a consultation form.

## Run locally

Use Node.js 22.13 or newer.

```sh
npm ci
npm run dev
npm test
```

Open `http://127.0.0.1:3000`. Local mode validates and saves submissions in the ignored `.data/inquiries/` directory. Each saved inquiry includes the topic and its catalog reference. Use sample contact details for local testing. `PORT` and `HOST` can be set in the environment.

## Update site content

Edit `public/catalog.mjs` to update the property records, feature a listing on the homepage, or supply pricing, public location, and floor area. The same catalog defines the construction project and services. Keep the IDs stable so existing links and inquiry references continue to work. The initial listings and project are labeled samples. The existing photo credits and licenses are in `NOTICE.txt`.

Use display strings for `location`, `area` (including units), and `price` (including currency and the rental period for a lease). The listing cards and property details share these values. Only localhost and loopback previews show example figures for the four sample listings. Adding any of the three fields disables the example values for that listing. Remove the sample flag when publishing a verified property.

Property type counts come from the current sale or lease inventory. To check draft retention, start a property inquiry, return to results, open Get Expert Advice, then revisit the same property inquiry. Each draft lives in the current page's memory until sent or discarded. Reloading or closing the page clears all drafts.

## Enable email delivery

Copy `.env.example` to `.env`. Set `INQUIRY_MODE=email`, put the receiving inbox in `INQUIRY_TO`, and supply `INQUIRY_FROM` from a verified sender domain plus `RESEND_API_KEY`. Keep those values in the local environment or the hosting provider’s environment settings. The visitor’s email is used as the reply-to address.

In production, email delivery is required. The form confirms an inquiry after the mail provider accepts it. If delivery fails, the page keeps the visitor’s details and allows them to retry. Test delivery to the configured inbox before publishing.

## Vercel

Vercel serves `public/` as static assets and runs `api/inquiries.mjs` for submissions. The homepage can load independently of the inquiry service. Set the email variables in the Vercel project’s environment settings to enable live delivery.
