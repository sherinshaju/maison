# Maison Samira Maatouk (MSM)

# QR Digital Menu Management System

## Product Requirements & Development Blueprint

**Document type:** Product requirements document (PRD) and
implementation blueprint\
**Project:** Centralised digital menu platform for 7 MSM branches\
**Version:** 1.0\
**Status:** Initial specification --- confirm open decisions before
development

------------------------------------------------------------------------

## 1. Project Overview

Maison Samira Maatouk (MSM) requires a centralised, web-based digital
menu management system for its seven restaurant/café branches in the
UAE.

The platform will allow the central team to manage products, categories,
prices, images, videos, offers, promotional banners, branches and QR
codes from one administration dashboard. Each branch will have its own
customer-facing QR menu and may have different product availability,
prices, offers and banners.

The system must avoid maintaining seven separate menus. Products and
content should be created centrally and assigned to selected branches,
while branch-specific overrides can be applied where necessary.

### 1.1 Main objectives

-   Manage all seven branches from one platform.
-   Create products and categories once and reuse them across branches.
-   Support branch-specific prices and availability.
-   Publish global or branch-specific offers and banners.
-   Display product images and videos in a polished mobile-first menu.
-   Generate a unique QR code and menu URL for each branch.
-   Direct customers to the correct branch's Google review page.
-   Make routine menu updates possible without developer assistance.
-   Keep the architecture extensible for future online ordering.

### 1.2 Project scope

**Included in the initial release**

-   Admin dashboard
-   Product and category management
-   Seven-branch management
-   Branch assignment and price overrides
-   Product availability controls
-   Global and branch-specific offers
-   Global and branch-specific banners
-   Image and video management
-   Customer-facing QR menus
-   Google review links
-   User roles and permissions
-   Basic menu scan analytics
-   Audit history for important changes

**Not assumed for the initial release**

-   Online ordering and checkout
-   Payment gateway integration
-   POS integration
-   Delivery aggregator integration
-   Loyalty points
-   Customer accounts
-   Native iOS or Android applications

These can be planned as later phases if required.

------------------------------------------------------------------------

## 2. Users and Roles

The system should support role-based access control.

### 2.1 Super Admin

Full access to all system functions.

-   Create, edit and deactivate branches.
-   Create and manage products and categories.
-   Assign products to branches.
-   Set default prices and branch-specific prices.
-   Create global and branch-specific offers and banners.
-   Manage users and permissions.
-   Manage QR codes and menu settings.
-   View analytics and audit logs.
-   Publish, unpublish and schedule content.

### 2.2 Marketing / Central Menu Manager

Access to central menu and promotional content.

-   Manage products, categories, images and videos.
-   Create global campaigns, offers and banners.
-   Assign promotions to selected branches.
-   Schedule promotional content.
-   View menu analytics.
-   Manage product descriptions and translations.

Permissions should be configurable by the Super Admin.

### 2.3 Branch Manager

Access limited to the manager's assigned branch or branches.

-   View the branch menu.
-   Change branch-specific prices if permitted.
-   Mark products available or sold out.
-   Manage branch-specific offers and banners if permitted.
-   Update branch contact information and Google review link if
    permitted.
-   View branch-level QR scan analytics.

A branch manager must not be able to change global product information
or another branch's settings unless explicitly authorised.

### 2.4 Staff (optional)

A limited role for quick operational tasks, such as marking products
sold out or available. Staff should not have access to prices, global
settings or user management unless permission is granted.

------------------------------------------------------------------------

## 3. Main Admin Dashboard

The dashboard should provide a summary of the entire MSM menu operation.

### 3.1 Dashboard overview

Display summary cards such as:

-   Total branches
-   Active branches
-   Total products
-   Active categories
-   Products assigned to branches
-   Active offers
-   Active banners
-   Total QR scans
-   Recent product updates

### 3.2 Dashboard navigation

Recommended navigation:

1.  Dashboard
2.  Products
3.  Categories
4.  Branches
5.  Branch Menu & Pricing
6.  Offers & Promotions
7.  Banners
8.  Media Library
9.  QR Codes
10. Reviews & Branch Links
11. Analytics
12. Users & Roles
13. Audit Log
14. Settings

The interface should be simple, responsive and suitable for
non-technical marketing and restaurant staff.

------------------------------------------------------------------------

## 4. Product Management

Products should be stored centrally and then assigned to one or more
branches.

### 4.1 Product fields

Each product should support:

  Field               Description
  ------------------- ------------------------------------
  Product ID          Unique system-generated identifier
  Product name        Main product name
  Slug                URL-friendly identifier, if needed
  Category            Linked menu category
  Description         Product description
  Short description   Optional brief description
  Base price          Default price in AED
  Product image       Main image
  Additional images   Optional gallery
  Video               Optional product video
  SKU / item code     Optional internal reference
  Dietary labels      E.g. vegetarian, vegan
  Allergens           Optional allergen information
  Tags                Search and filtering labels
  Display order       Sort position in the menu
  Status              Draft, active or archived
  Featured            Whether to highlight the product
  Languages           English and Arabic content
  Created / updated   Timestamps and user references

The system should allow products to be saved as drafts before
publishing.

### 4.2 Product media

-   Upload product images.
-   Upload or attach product videos.
-   Support image previews before publishing.
-   Validate supported file types and file sizes.
-   Optimise images for fast mobile loading.
-   Store media centrally and reuse it across branches.
-   Allow a main image and multiple gallery images.
-   Provide descriptive alternative text where appropriate.

Recommended image formats: WebP, JPEG and PNG.\
Recommended video formats: MP4 (H.264), subject to hosting and browser
support.

### 4.3 Product assignment

A product may be assigned to:

-   All active branches
-   Selected branches only
-   No branches (unassigned/draft)

Assignment should be managed through a clear branch selector.

### 4.4 Product visibility and availability

These states must be separate:

-   **Global status:** Whether the product is active in the central
    catalogue.
-   **Branch assignment:** Whether the product belongs to a branch menu.
-   **Branch availability:** Whether the product can currently be
    ordered or viewed as available at that branch.

A branch manager may mark an assigned product as sold out without
deactivating it globally or affecting other branches.

### 4.5 Product updates

When the central team updates a shared product's name, description or
media, the changes should flow to all branches using that product unless
a future branch-specific content override is explicitly supported.

Branch price and availability overrides must remain unchanged when
shared product details are updated.

------------------------------------------------------------------------

## 5. Category Management

The central team should create and manage categories.

Example categories:

-   Breakfast
-   Hot Coffee
-   Cold Coffee
-   Tea
-   Fresh Juices
-   Cold Drinks
-   Sandwiches
-   Main Courses
-   Desserts
-   Bakery
-   Seasonal Specials

Category fields:

-   Category name
-   Arabic category name
-   Description
-   Category image (optional)
-   Display order
-   Active/inactive status
-   Branch assignment or visibility rules
-   Optional parent category

The menu should only show categories that contain visible products for
the selected branch, unless the administrator chooses to show empty
categories.

------------------------------------------------------------------------

## 6. Branch Management

The platform must support seven branches initially and allow more
branches to be added later without structural changes.

### 6.1 Branch fields

  Field                 Description
  --------------------- ------------------------------------
  Branch ID             Unique system-generated identifier
  Branch name           Official branch name
  Branch code           Short unique code
  Address               Full branch address
  Phone                 Branch contact number
  Email                 Optional branch email
  Google Maps URL       Map/location link
  Google review URL     Review destination for that branch
  Logo / branch image   Optional branch image
  Time zone             Default UAE time zone
  Status                Active or inactive
  QR menu URL           Unique public menu address

### 6.2 Branch administration

The administrator should be able to:

-   Add a branch.
-   Edit branch information.
-   Activate or deactivate a branch.
-   Assign a manager.
-   Assign products and categories.
-   Configure branch pricing.
-   Configure branch-specific offers and banners.
-   Generate or regenerate the branch QR code.
-   Preview the branch's customer-facing menu.

Deactivating a branch must not delete its historical records.

------------------------------------------------------------------------

## 7. Branch-Specific Pricing

This is a core requirement.

A product has one central default price, but each branch can override
that price.

### 7.1 Example

  Product        Default price   Galleria   BAS Mall   Reem Hospital
  ------------ --------------- ---------- ---------- ---------------
  Cappuccino            AED 22     AED 22     AED 24          AED 20
  Latte                 AED 23     AED 23     AED 25          AED 21
  Americano             AED 18     AED 18     AED 20          AED 18

The remaining branches follow the same structure.

### 7.2 Pricing rules

1.  When a product is assigned to a branch, its default price is used
    initially.
2.  The branch manager or authorised admin can enter a different branch
    price.
3.  If no override exists, the system uses the default price.
4.  If the central default price changes, branches without an override
    inherit the new default.
5.  Branches with an explicit override retain their own price.
6.  The admin must be able to see which branches use the default price
    and which have custom prices.
7.  Prices must be stored as decimal values, not floating-point values.
8.  The currency should initially be AED.
9.  Price changes should be recorded in the audit log.

### 7.3 Recommended pricing interface

For each product, show a branch pricing table with:

-   Branch name
-   Assigned / not assigned
-   Default price
-   Branch price
-   Uses default / custom price
-   Availability
-   Last updated

Provide bulk actions where appropriate, such as applying the default
price to selected branches or updating selected branch prices.

------------------------------------------------------------------------

## 8. Offers and Promotions

Offers must support both global and branch-specific publishing.

### 8.1 Offer types

-   Percentage discount
-   Fixed amount discount
-   Buy One Get One
-   Combo / meal deal
-   Special menu
-   Festive promotion
-   Text-only announcement

The system should allow a custom offer type or description when
necessary.

### 8.2 Offer fields

-   Offer title
-   Short description
-   Full description
-   Offer image or video
-   Offer type
-   Start date and time
-   End date and time
-   Applicable products or categories
-   Applicable branches
-   Global or branch-specific scope
-   Terms and conditions
-   Display priority
-   Active / inactive / scheduled status

### 8.3 Offer publishing rules

**Global offer:** The administrator can publish an offer to all branches
or selected branches.

**Branch-specific offer:** The offer appears only on the selected branch
menu.

**Scheduling:** Offers should automatically become active at the start
time and inactive at the end time.

**Important:** The digital menu should not imply that an offer changes
the product's actual price unless the offer's pricing rules have been
configured and approved. For display-only promotions, show the terms
clearly.

------------------------------------------------------------------------

## 9. Banner Management

Banners are promotional visuals displayed on the customer-facing menu.

### 9.1 Banner fields

-   Banner title / internal name
-   Image or video
-   Optional click-through URL
-   Start and end date/time
-   Target branches
-   Global or branch-specific scope
-   Display order / priority
-   Active, inactive or scheduled status
-   Alt text

### 9.2 Banner behaviour

-   Main dashboard can publish a banner globally.
-   Admin can select only certain branches.
-   Branch managers may publish local banners if permitted.
-   Multiple banners can be displayed in a carousel.
-   Expired banners should stop displaying automatically.
-   The mobile layout must crop or scale images appropriately.
-   Banners should be optimised to avoid slowing down the menu.

------------------------------------------------------------------------

## 10. Customer-Facing QR Digital Menu

Each branch must have a unique QR code and public menu URL.

### 10.1 Customer journey

1.  Customer scans the QR code at the table or counter.
2.  The branch-specific menu opens in the customer's mobile browser.
3.  The system identifies the branch from the QR URL.
4.  The customer sees the correct branch name and menu.
5.  The customer browses categories, products, images and videos.
6.  The customer sees the applicable prices, offers and banners.
7.  The customer can open the branch's Google review page.

No app installation should be required.

### 10.2 Suggested URL pattern

Use stable, readable branch URLs, for example:

-   `https://menu.example.com/galleria`
-   `https://menu.example.com/bas-mall`
-   `https://menu.example.com/reem-hospital`

The actual domain must be selected and configured by the MSM project
owner.

QR codes should point to stable branch URLs, not temporary menu URLs, so
that future menu changes do not require printing new QR codes.

### 10.3 Customer menu layout

Recommended page structure:

1.  MSM logo and branch name
2.  Main promotional banner
3.  Active offers
4.  Category navigation
5.  Product list
6.  Product detail view
7.  Branch information
8.  Google review button
9.  Language selector

### 10.4 Product card

Each product card should support:

-   Product image or video thumbnail
-   Product name
-   Short description
-   Branch-specific price
-   Dietary labels, if supplied
-   Sold-out indication
-   Optional featured label

A product detail view can show the full description, media gallery,
allergens and other supplied information.

### 10.5 Mobile-first requirements

-   Responsive layout for mobile phones and tablets.
-   Fast loading on mobile data.
-   Clear text and accessible contrast.
-   Touch-friendly category navigation.
-   Lazy-load images and videos.
-   Avoid autoplay with sound.
-   Provide a fallback image if video cannot play.
-   Handle unavailable or archived products gracefully.

------------------------------------------------------------------------

## 11. Google Reviews

Each branch should have its own Google review link.

### Initial implementation

-   Store a Google review URL against each branch.
-   Display a clear "Review us on Google" button on that branch's menu.
-   Open the correct branch's Google review page in a new browser tab or
    the Google Maps app where supported.
-   Allow an administrator to update the link.
-   Test every branch link before launch.

### Optional future integration

If MSM wants to display Google ratings or review content inside the
menu, investigate the official Google Business Profile / Places APIs and
their access, billing, attribution and display requirements.

The initial release should use direct review links. Do not collect
Google account credentials or attempt to post reviews on behalf of
customers.

------------------------------------------------------------------------

## 12. QR Code Management

The system should automatically generate a QR code for every active
branch.

Admin actions:

-   View QR code.
-   Download as PNG.
-   Download as SVG or print-ready PDF, if supported.
-   Copy the public menu URL.
-   Preview the menu.
-   Regenerate QR code if necessary.

QR codes should be linked to permanent branch URLs. If the branch menu
design or products change, the existing QR code should continue to work.

------------------------------------------------------------------------

## 13. Media Library

Provide a central media library for reusable images and videos.

Features:

-   Upload files.
-   Preview files.
-   Search by filename or tags.
-   Filter by image/video.
-   See where a file is being used.
-   Replace or remove unused media.
-   Validate formats and file sizes.
-   Optimise images and generate responsive variants.
-   Store media in reliable object storage or an equivalent managed
    media service.

Deleting media that is currently used by a product, banner or offer
should be prevented or require replacement confirmation.

------------------------------------------------------------------------

## 14. Analytics and Reporting

Initial analytics should be useful but simple.

### 14.1 Suggested metrics

-   Total QR menu scans
-   Scans by branch
-   Scans by date
-   Most viewed categories
-   Most viewed products
-   Offer/banner views, if tracking is implemented
-   Device type (where collected appropriately)

### 14.2 Reporting

Allow date-range filtering and CSV export for key reports.

Analytics should be privacy-conscious. Avoid collecting unnecessary
personal information. Explain any analytics or cookie use where legally
required.

------------------------------------------------------------------------

## 15. Audit History

Important changes should be recorded.

Examples:

-   Product created or edited
-   Product assigned to a branch
-   Price changed
-   Product marked sold out
-   Offer created or scheduled
-   Banner published
-   Branch activated or deactivated
-   User permissions changed

Each record should include:

-   User
-   Action
-   Affected record
-   Previous value where appropriate
-   New value where appropriate
-   Date and time

This is particularly important for branch-specific pricing.

------------------------------------------------------------------------

## 16. Language Support

Recommended initial languages:

-   English
-   Arabic

The data model should support translated fields for:

-   Product names
-   Product descriptions
-   Category names
-   Category descriptions
-   Offers
-   Banners and promotional text
-   Relevant branch information

The Arabic customer menu must support right-to-left (RTL) layout. Do not
rely on automatic translation for published product names or promotional
terms; allow authorised users to enter and review Arabic content.

------------------------------------------------------------------------

## 17. Suggested Database Structure

Use a relational database such as PostgreSQL.

The following is a logical starting point. Final table names and
relationships may be adjusted during technical design.

### 17.1 Core tables

**users** - id - name - email - password_hash /
authentication_provider_id - role_id - status - created_at - updated_at

**roles** - id - name - permissions

**branches** - id - name - code - address - phone - email -
google_maps_url - google_review_url - status - created_at - updated_at

**user_branches** - id - user_id - branch_id

Allows a branch manager to be assigned to one or more branches.

**categories** - id - parent_id (nullable) - name - description -
image_id - display_order - status - created_at - updated_at

**category_translations** - id - category_id - language_code - name -
description

**products** - id - sku - category_id - name - description -
short_description - base_price - status - is_featured - display_order -
created_at - updated_at

**product_translations** - id - product_id - language_code - name -
description - short_description

**product_media** - id - product_id - media_id - media_type -
is_primary - display_order

**branch_products** - id - branch_id - product_id - is_assigned -
is_available - custom_price (nullable) - display_order - updated_at -
updated_by

A unique constraint should prevent duplicate branch/product assignments.

**branch_categories** - id - branch_id - category_id - is_visible -
display_order

Use this table if category visibility/order needs to differ by branch.

**media** - id - file_url or storage_key - file_type - mime_type -
file_size - alt_text - uploaded_by - created_at

**offers** - id - title - description - offer_type - terms - start_at -
end_at - status - scope - created_by - created_at - updated_at

**offer_translations** - id - offer_id - language_code - title -
description - terms

**offer_branches** - id - offer_id - branch_id

**offer_products** - id - offer_id - product_id

**banners** - id - title - media_id - click_url - start_at - end_at -
status - scope - display_order - created_at - updated_at

**banner_branches** - id - banner_id - branch_id

**qr_codes** - id - branch_id - public_url - image_media_id (or stored
QR file reference) - created_at - updated_at

**audit_logs** - id - user_id - action - entity_type - entity_id -
old_values - new_values - created_at

**menu_scan_events** - id - branch_id - event_type - product_id
(nullable) - anonymous_session_id (optional, privacy-reviewed) -
created_at

### 17.2 Key database rules

-   Use unique IDs for all records.
-   Use foreign keys to maintain relationships.
-   Use decimal/numeric types for currency.
-   Use UTC timestamps in storage and display in the UAE time zone.
-   Keep branch overrides separate from central product records.
-   Do not duplicate a product record for every branch.
-   Use soft deletion or archival for important business records.
-   Add indexes for branch, product, category, status and date queries.
-   Enforce permissions on the server, not only in the user interface.

------------------------------------------------------------------------

## 18. Core Business Logic

### 18.1 Effective branch price

For a product assigned to a branch:

``` text
IF branch_products.custom_price IS NOT NULL:
    effective_price = branch_products.custom_price
ELSE:
    effective_price = products.base_price
```

The customer menu must always display the effective price for the QR
code's branch.

### 18.2 Product visibility

A product should appear only when:

-   The central product is active.
-   The product is assigned to the selected branch.
-   The branch is active.
-   The product is available, unless the menu design intentionally shows
    sold-out products.
-   The product's category is visible for that branch, if category-level
    visibility is enabled.

### 18.3 Global and branch-specific content

-   Global content is eligible to appear at all branches or at the
    branches explicitly selected.
-   Branch-specific content appears only at its assigned branch.
-   Date scheduling and active status must be checked before content is
    displayed.
-   Define and test rules for overlapping promotions and banner
    priorities.

### 18.4 Branch identification

The branch should be determined by the public branch URL or QR
destination. Do not rely on a customer manually choosing a branch when
scanning a branch-specific QR code.

------------------------------------------------------------------------

## 19. Recommended Technical Architecture

The system should be a responsive web application with two main
interfaces:

1.  **Admin application:** Secure dashboard for MSM administrators and
    branch managers.
2.  **Public menu application:** Fast, mobile-first customer menu.

### Suggested technology stack

This is a recommendation, not a mandatory choice.

  Layer            Suggested technology
  ---------------- --------------------------------------------------
  Frontend         Next.js / React
  Backend          Next.js server routes or a separate API
  Database         PostgreSQL
  Authentication   Supabase Auth or an equivalent secure provider
  File storage     Supabase Storage or S3-compatible object storage
  Hosting          Vercel or equivalent
  QR generation    Server-side QR code library
  Analytics        Privacy-conscious first-party event tracking

A managed backend such as Supabase may reduce initial development
effort. The final stack should be selected based on the developer's
skills, expected traffic, hosting costs, security needs and maintenance
plan.

### Architecture principles

-   Keep admin and public menu permissions separate.
-   Enforce authorisation on every protected server action.
-   Never expose database service keys or secrets in frontend code.
-   Use a storage service for media rather than storing large files in
    database rows.
-   Cache public menu data carefully and invalidate cache after
    publishing changes.
-   Ensure branch price and availability updates become visible
    promptly.
-   Maintain database backups and a tested recovery process.

------------------------------------------------------------------------

## 20. Security and Reliability Requirements

-   Secure authentication for all admin users.
-   Role-based access control.
-   Branch-level data restrictions.
-   Server-side validation for all changes.
-   Rate limiting on public endpoints and authentication.
-   Secure file upload validation.
-   HTTPS across the platform.
-   Protection against common web vulnerabilities.
-   Regular database backups.
-   Error logging and monitoring.
-   No public access to admin data.
-   No sensitive credentials stored in frontend code.
-   Audit records for important changes.

The system should be tested for mobile performance, accessibility and
common security risks before launch.

------------------------------------------------------------------------

## 21. Recommended Development Phases

### Phase 1 --- Foundation

-   Confirm requirements and technology stack.
-   Set up project, database and hosting.
-   Build authentication and roles.
-   Create the seven branch records.
-   Build the main admin dashboard shell.

**Deliverable:** Secure system foundation.

### Phase 2 --- Menu Management

-   Product CRUD.
-   Category CRUD.
-   Media upload.
-   Product assignment to branches.
-   Branch-specific prices.
-   Branch-specific availability.
-   Product and category ordering.

**Deliverable:** Working central menu management.

### Phase 3 --- Promotions

-   Global and branch-specific offers.
-   Global and branch-specific banners.
-   Scheduling.
-   Promotional media.
-   Publishing and expiry rules.

**Deliverable:** Central promotional content management.

### Phase 4 --- Customer QR Menu

-   Public branch URLs.
-   Responsive menu design.
-   Category navigation.
-   Product details and media.
-   Effective branch prices.
-   Sold-out states.
-   English and Arabic display.
-   Google review links.

**Deliverable:** Customer-ready digital menus.

### Phase 5 --- QR, Analytics and Controls

-   QR code generation and downloads.
-   Branch analytics.
-   Audit history.
-   User permissions review.
-   Performance and security testing.

**Deliverable:** Operational platform ready for rollout.

### Phase 6 --- Launch and Improvement

-   Enter and verify real MSM menu data.
-   Verify branch prices.
-   Test every branch QR code.
-   Test all promotional schedules.
-   Train central and branch users.
-   Launch branch by branch.
-   Collect feedback and prioritise improvements.

**Deliverable:** Live system across all seven branches.

------------------------------------------------------------------------

## 22. Acceptance Criteria

The initial release should not be considered complete until the
following tests pass.

### Admin and branch setup

-   [ ] Super Admin can log in securely.
-   [ ] Admin can create, edit and deactivate branches.
-   [ ] All seven MSM branches can be configured.
-   [ ] Branch managers can only access authorised branches.

### Products and categories

-   [ ] Admin can create, edit, archive and publish products.
-   [ ] Admin can create and reorder categories.
-   [ ] Admin can upload product images and videos.
-   [ ] Products can be assigned to selected branches.
-   [ ] Shared product details update across assigned branches.

### Pricing and availability

-   [ ] Each branch can have its own product price.
-   [ ] A branch without a custom price inherits the default price.
-   [ ] Updating the default price does not overwrite custom branch
    prices.
-   [ ] Sold-out status at one branch does not affect other branches.
-   [ ] Price changes are recorded in the audit log.

### Offers and banners

-   [ ] Admin can publish global offers.
-   [ ] Admin can publish offers to selected branches.
-   [ ] Admin can publish global banners.
-   [ ] Admin can publish branch-specific banners.
-   [ ] Scheduled content starts and expires correctly.

### Customer menu

-   [ ] Each branch has a unique public menu URL.
-   [ ] Each QR code opens the correct branch menu.
-   [ ] Correct branch prices are displayed.
-   [ ] Only applicable products, offers and banners are shown.
-   [ ] Menu works on common mobile browsers.
-   [ ] English and Arabic layouts work correctly.
-   [ ] Google review button opens the correct branch link.

### Reliability

-   [ ] Admin pages are protected.
-   [ ] Public users cannot access admin functions.
-   [ ] Media uploads are validated.
-   [ ] Backups and recovery procedures are configured.
-   [ ] No critical errors remain in launch testing.

------------------------------------------------------------------------

## 23. Open Decisions Before Development

These decisions should be confirmed by MSM before finalising the
technical design.

  -----------------------------------------------------------------------
  Decision                Initial recommendation  Status
  ----------------------- ----------------------- -----------------------
  Customer ordering       Menu-only for Phase 1;  To confirm
                          ordering later          

  Languages               English and Arabic      To confirm

  Admin platform          Responsive web          Recommended
                          dashboard               

  Customer platform       Mobile web menu via QR  Recommended

  Branch access           Central admin + branch  To confirm
                          managers                

  Google reviews          Direct branch-specific  Recommended
                          review links            

  Currency                AED                     Recommended

  Branch count            7 initially, expandable Confirmed requirement

  QR structure            One permanent URL per   Recommended
                          branch                  

  POS integration         Future phase, if needed To confirm
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 24. Information Needed From MSM

Before implementation, collect:

1.  Official names of all seven branches.
2.  Branch addresses and contact details.
3.  Google Maps links.
4.  Google review links for each branch.
5.  Final MSM logo and brand guidelines.
6.  Current master menu and category list.
7.  Product names, descriptions and images.
8.  Default prices and branch-specific price lists.
9.  English and Arabic product content.
10. Offers and promotional calendar.
11. Banner artwork and preferred dimensions.
12. Names and email addresses of users who need dashboard access.

------------------------------------------------------------------------

## 25. Final Product Vision

The final platform should work as a single source of truth for MSM's
digital menus.

The central marketing/admin team creates and maintains the master
catalogue. Products are assigned to the relevant branches. Each branch
can have its own prices, availability and promotions. The system
publishes the correct content to that branch's permanent QR menu URL.

When the central team updates a product image or description, the change
is reflected across the branches using that product. When a branch
changes its price or marks an item sold out, only that branch is
affected.

The result is a scalable, easy-to-manage digital menu platform for all
seven Maison Samira Maatouk branches, with the ability to add more
branches and future features without rebuilding the system.

**Core principle: One central management platform. Seven independent
branch menus. One consistent MSM brand experience.**
