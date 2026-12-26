# Database

Made by `node docs/make-database.mjs` from `apps/api/prisma/schema.prisma`. 57 tables, 53 links.

Money is stored in paise. Dates are stored in UTC. Payment, consent, campaign and audit rows are never deleted with their owner (Restrict).

## Identity

`User`, `ProfileType`, `UserProfileType`, `AdminRole`, `Session`, `OtpChallenge`, `OtpEvent`, `AuthTicket`, `RateLimit`

```mermaid
erDiagram
  ProfileType |o--o{ User : primaryProfileTypeId
  Location |o--o{ User : locationId
  AdminRole |o--o{ User : adminRoleId
  User ||--o{ UserProfileType : userId
  ProfileType ||--o{ UserProfileType : profileTypeId
  User ||--o{ Session : userId
```

## Taxonomy

`Location`, `Category`, `CategoryField`

```mermaid
erDiagram
  Location |o--o{ Location : parentId
  Category |o--o{ Category : parentId
  Category ||--o{ CategoryField : categoryId
```

## Listings

`Listing`, `JobDetails`, `PropertyDetails`, `EventDetails`, `ListingImage`, `Media`, `ListingStatusHistory`, `Favourite`, `Review`, `ListingReport`

```mermaid
erDiagram
  Category ||--o{ Listing : categoryId
  Location |o--o{ Listing : locationId
  User ||--o{ Listing : ownerId
  Listing ||--o{ JobDetails : listingId
  Listing ||--o{ PropertyDetails : listingId
  Listing ||--o{ EventDetails : listingId
  Listing ||--o{ ListingImage : listingId
  Media ||--o{ ListingImage : mediaId
  Listing ||--o{ ListingStatusHistory : listingId
  User ||--o{ Favourite : userId
  Listing ||--o{ Favourite : listingId
  Listing ||--o{ Review : listingId
  User ||--o{ Review : userId
  Listing ||--o{ ListingReport : listingId
```

## Leads

`ListingVisitor`, `ListingDaily`, `Message`, `SavedSearch`, `Lead`, `LeadActivity`

```mermaid
erDiagram
  Listing ||--o{ ListingVisitor : listingId
  Listing ||--o{ ListingDaily : listingId
  User ||--o{ Message : senderId
  User ||--o{ Message : recipientId
  Listing |o--o{ Message : listingId
  User ||--o{ SavedSearch : userId
  Listing ||--o{ Lead : listingId
  Lead ||--o{ LeadActivity : leadId
```

## Money

`SubscriptionPlan`, `PlanCredit`, `Subscription`, `Payment`, `Refund`, `WebhookEvent`

```mermaid
erDiagram
  User ||--o{ PlanCredit : userId
  SubscriptionPlan ||--o{ PlanCredit : planId
  Listing ||--o{ Subscription : listingId
  SubscriptionPlan ||--o{ Subscription : planId
  User ||--o{ Payment : userId
  Subscription |o--o{ Payment : subscriptionId
  Advertisement |o--o{ Payment : advertisementId
  Payment ||--o{ Refund : paymentId
```

## Advertising

`AdPackage`, `Advertisement`

```mermaid
erDiagram
  User ||--o{ Advertisement : userId
  AdPackage ||--o{ Advertisement : packageId
```

## WhatsApp

`WaContact`, `WaConsentVersion`, `WaConsent`, `WaSuppression`, `WaList`, `WaListMember`, `WaImport`, `WaTemplate`, `WaCampaign`, `WaRecipient`

```mermaid
erDiagram
  User |o--o{ WaContact : userId
  WaContact ||--o{ WaConsent : contactId
  WaConsentVersion |o--o{ WaConsent : versionId
  WaList ||--o{ WaListMember : listId
  WaContact ||--o{ WaListMember : contactId
  WaTemplate ||--o{ WaCampaign : templateId
  WaCampaign ||--o{ WaRecipient : campaignId
  WaContact ||--o{ WaRecipient : contactId
```

## Notifications, jobs, operations

`Notification`, `NotificationDelivery`, `NotificationPreference`, `PushToken`, `BackgroundJob`, `Setting`, `AuditLog`, `ContentPage`, `Redirect`, `LegacyRecord`, `LegacyMap`

```mermaid
erDiagram
  User ||--o{ Notification : userId
  Notification ||--o{ NotificationDelivery : notificationId
  User ||--o{ NotificationPreference : userId
  User ||--o{ PushToken : userId
```
