# «Будьмо!» (Cheers!) Privacy Policy

**Data controller:** Pavlo, private individual, the app's developer. **Contact:** tepasha.90@gmail.com, support on Telegram: [t.me/cheers_support_bot](https://t.me/cheers_support_bot).
**Effective date:** 30 November 2026.

## What we collect and why

| Data | Purpose and recipients |
|---|---|
| Email and account | Sign-in and email verification through Firebase Authentication; we never see your password |
| Google/Apple email, name and the photo you allow | Sign-in with that provider; we never see the provider's password |
| Date of birth and acceptance of the terms | Checking the declared age of 21+, recording consent; private Firebase profile, visible to you and the administrators |
| Name, photo, bio, optional interests and preferences | Your profile for meeting people; Firebase and permitted users |
| Location | GPS on the device to compute distances. Search uses your area; showing yourself nearby is a separate opt-in. Only a rounded position (0.02° grid, about 2 km north–south) is sent to your profile |
| Visit time | Technical presence in Firebase; your last-seen time is not shown to other people |
| Messages and meetup proposals | Conversations; stored encrypted in Firebase, readable by the people in the chat. This is not end-to-end encryption |
| Tables, meetups, places and replies | Shown to other verified adult users; Firebase |
| Push token, platform and language | Delivery through Firebase Functions, Expo and Apple/Google |
| Reports and blocks | Abuse handling by the administrators and safety; Firebase |
| Progress, friends and saved items | Account features; private Firebase documents |
| Advertising | Google AdMob shows non-personalised ads. The SDK receives the device advertising ID (Android), IP address, approximate location derived from the IP, device model and ad interactions, for ad delivery, frequency capping and fraud prevention. Precise location, your profile and your messages are never passed to advertising. In the EEA/UK consent is requested; you can change it in Profile → "Ad settings" |
| Crash reports | Sentry: error stack, build version, OS and device characteristics. JavaScript events are stripped of messages, profile, user and network payloads; session replay and screenshots are off |

Showing yourself nearby is off by default. A district you pick by hand is never published as a GPS position. You can turn showing yourself off in Profile; deleting the coordinates on the server needs a connection. A rounded position can still reveal your area. Public events contain the meeting place and stay shared even between people who blocked each other; a blocked person's ability to join is limited.

Message text is not included in standard push notifications: they carry generic text and the chat route. We do not use personalised advertising or cross-app tracking; on iOS the tracking permission (ATT) is not requested. You can reset the advertising ID in your phone settings. Google photos are loaded from Google; arbitrary external profile photos are not shown.

## Legal bases and providers

We process data to perform our contract with you (providing the app's features), on the basis of your voluntary consent (showing yourself nearby, push notifications, advertising in the EEA/UK), our legitimate interest (user safety, abuse prevention, crash diagnostics) and to comply with the law.
Infrastructure providers: Google Firebase, Google AdMob (advertising; [Google's policy](https://policies.google.com/technologies/partner-sites)), Expo, Apple/Google and Sentry. Providers may process data on servers in the USA, the EU and other countries; international transfers rely on their standard contractual clauses.

## Retention and deletion

Account data is kept until you delete the account. Deletion requires signing in again with your password, Google or Apple, and erases your sign-in, profile, private data, friends, saved items, blocks, your own events, your participation in other people's events, devices, and your name and photo in chats. Groups stay for the other members; administrator rights are transferred.

Messages stay in your contacts' chats without your name or photo. A UID may remain as a pseudonymous technical identifier. Content another person has already stored offline cannot be recalled remotely.

Tables last 4 hours. Meetups are visible until 24 hours after they start, then archived for 30 days. Reports are kept for 90 days after the server receives them; when an account is deleted, names and photos are erased and technical UIDs stay for moderation. Clean-up runs on a schedule. A push registration lasts up to 24 hours without renewal; expired records are removed after one more day. Push receipts: up to 24 hours. Crash reports are kept in Sentry for up to 90 days. Google Firebase infrastructure backups are overwritten within their own retention periods.

Delete it yourself: Profile → Delete account. Request without the app: tepasha.90@gmail.com or https://gen-lang-client-0429616726.web.app/delete-account.

## Your rights and age limit

For access, correction, deletion, portability, withdrawing consent or a complaint, write to tepasha.90@gmail.com. We reply within 30 days. You can also complain to the data protection authority of your country.
The app is for people aged 21 and over. We check the declared date of birth on the server, without checking documents. A younger person gets no access to the shared features. Deleting such an account requires the same re-authentication.

## Security and changes

Access is limited by Firebase Auth and Firestore rules, data in transit uses TLS, and the native local cache is encrypted. Chat encryption is not end-to-end. We announce material changes and publish the current policy at this address.
