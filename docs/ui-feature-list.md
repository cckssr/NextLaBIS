---
title: Feature list
description: Every feature the openBIS web UI should support, linked to its epic and issue.
---

This is the list of every feature the new openBIS web UI should support, derived from analysis of the current Admin UI, ELN-LIMS UI, Java V3 API, Data Store Server, Screening module, core plugins, and Python API (PyBIS).

Each section is an epic, and each feature links to its issue, which shows the current status. Planning happens in the issues; this page only gives the overview. Crossed-out items are not going to be built.

---

## 1. AUTHENTICATION & SESSION MANAGEMENT

Epic: [#53](https://github.com/cckssr/NextLaBIS/issues/53)

- Login with username/password ([#55](https://github.com/cckssr/NextLaBIS/issues/55))
- Login as another user (admin impersonation) ([#56](https://github.com/cckssr/NextLaBIS/issues/56))
- Anonymous login (if enabled) ([#57](https://github.com/cckssr/NextLaBIS/issues/57))
- Logout ([#58](https://github.com/cckssr/NextLaBIS/issues/58))
- Session keep-alive / auto-refresh ([#59](https://github.com/cckssr/NextLaBIS/issues/59))
- Session expiry handling and re-login prompt ([#60](https://github.com/cckssr/NextLaBIS/issues/60))
- Display current session information (user, roles, login time) ([#61](https://github.com/cckssr/NextLaBIS/issues/61))
- Personal Access Token (PAT) management ([#629](https://github.com/cckssr/NextLaBIS/issues/629))
  - Create PATs with name, validity period, session expiry
  - List all PATs (admin)
  - Edit PAT settings (admin)
  - Revoke/delete PATs
  - View PAT last access information (admin)
- Active sessions overview (admin) ([#630](https://github.com/cckssr/NextLaBIS/issues/630))

---

## 2. NAVIGATION & LAYOUT

Epic: [#62](https://github.com/cckssr/NextLaBIS/issues/62)

### 2.1 Main Navigation Structure

- Tab-based or sidebar navigation with major sections ([#631](https://github.com/cckssr/NextLaBIS/issues/631)):
  - Lab Notebook (ELN)
  - Inventory / LIMS
  - Database browser (admin)
  - Types management (admin)
  - Users management (admin)
  - Tools / Utilities
- Breadcrumb navigation showing current hierarchy path ([#100](https://github.com/cckssr/NextLaBIS/issues/100))
- Back/forward browser history support ([#101](https://github.com/cckssr/NextLaBIS/issues/101))
- Multi-tab workspace (open multiple entities simultaneously) ([#102](https://github.com/cckssr/NextLaBIS/issues/102))
  - Tab switching
  - Close tabs
  - Unsaved changes indicator per tab

### 2.2 Side Menu / Tree Browser

- Hierarchical tree navigation (Space > Project > Collection > Object > Dataset) ([#103](https://github.com/cckssr/NextLaBIS/issues/103))
- Expand/collapse tree nodes ([#104](https://github.com/cckssr/NextLaBIS/issues/104))
- Lazy loading of tree children ([#105](https://github.com/cckssr/NextLaBIS/issues/105))
- Filter/search within tree ([#106](https://github.com/cckssr/NextLaBIS/issues/106))
- Context menu on tree nodes (create, delete, move, etc.) ([#107](https://github.com/cckssr/NextLaBIS/issues/107))
- Drag-and-drop in tree (move entities) ([#108](https://github.com/cckssr/NextLaBIS/issues/108))

### 2.3 Responsive Layout

- Desktop layout (multi-column) ([#109](https://github.com/cckssr/NextLaBIS/issues/109))
- Tablet layout adaptation ([#110](https://github.com/cckssr/NextLaBIS/issues/110))
- Mobile layout adaptation ([#111](https://github.com/cckssr/NextLaBIS/issues/111))
- Full-screen / focus mode ([#112](https://github.com/cckssr/NextLaBIS/issues/112))
- Resizable panels (tree vs. content) ([#113](https://github.com/cckssr/NextLaBIS/issues/113))

---

## 3. ENTITY MANAGEMENT - CORE ENTITIES

Epic: [#63](https://github.com/cckssr/NextLaBIS/issues/63)

### 3.1 Spaces

- List all spaces ([#114](https://github.com/cckssr/NextLaBIS/issues/114))
- Create space (code, description) ([#115](https://github.com/cckssr/NextLaBIS/issues/115))
- Edit space (description) ([#116](https://github.com/cckssr/NextLaBIS/issues/116))
- Delete space (with confirmation) (power user) ([#117](https://github.com/cckssr/NextLaBIS/issues/117))
- View space details (projects, objects, metadata) ([#118](https://github.com/cckssr/NextLaBIS/issues/118))
- Freeze space (make immutable) (admin) ([#119](https://github.com/cckssr/NextLaBIS/issues/119))
  - Freeze for projects
  - Freeze for objects
- Search spaces ([#120](https://github.com/cckssr/NextLaBIS/issues/120))

### 3.2 Projects

- List projects (within space or globally) ([#121](https://github.com/cckssr/NextLaBIS/issues/121))
- Create project (code, description, space assignment) ([#122](https://github.com/cckssr/NextLaBIS/issues/122))
- Edit project (description, space reassignment) ([#123](https://github.com/cckssr/NextLaBIS/issues/123))
- Delete project (with confirmation) (power user) ([#124](https://github.com/cckssr/NextLaBIS/issues/124))
- View project details (collections, objects, metadata) ([#125](https://github.com/cckssr/NextLaBIS/issues/125))
- Move project between spaces (rights check) ([#126](https://github.com/cckssr/NextLaBIS/issues/126))
- Search projects ([#127](https://github.com/cckssr/NextLaBIS/issues/127))

### 3.3 Collections (old: Experiments)

- List collections (within project or globally) ([#128](https://github.com/cckssr/NextLaBIS/issues/128))
- Create collection (code, type, project assignment) ([#129](https://github.com/cckssr/NextLaBIS/issues/129))
- Edit collection properties ([#130](https://github.com/cckssr/NextLaBIS/issues/130))
- Delete collection (trackable, goes to trash) ([#131](https://github.com/cckssr/NextLaBIS/issues/131))
- View collection details (objects, datasets, properties) ([#132](https://github.com/cckssr/NextLaBIS/issues/132))
- Move collection between projects ([#133](https://github.com/cckssr/NextLaBIS/issues/133))
- Freeze collection (admin) ([#134](https://github.com/cckssr/NextLaBIS/issues/134))
  - Freeze for objects
  - Freeze for datasets
- Search collections by type, properties, project, space ([#135](https://github.com/cckssr/NextLaBIS/issues/135))
- Pagination through collection tables ([#136](https://github.com/cckssr/NextLaBIS/issues/136))

### 3.4 Objects / Samples

- List objects (within collection, project, space, or globally) ([#137](https://github.com/cckssr/NextLaBIS/issues/137))
- Create object (code, type, space/project/collection assignment) ([#138](https://github.com/cckssr/NextLaBIS/issues/138))
- Edit object properties ([#139](https://github.com/cckssr/NextLaBIS/issues/139))
- Delete object (trackable, goes to trash) ([#140](https://github.com/cckssr/NextLaBIS/issues/140))
- View object details (properties, datasets, parents, children, components) ([#141](https://github.com/cckssr/NextLaBIS/issues/141))
- Move object between spaces/projects/collections ([#142](https://github.com/cckssr/NextLaBIS/issues/142))
- Manage parent-child relationships ([#143](https://github.com/cckssr/NextLaBIS/issues/143))
  - Add/remove parents
  - Add/remove children
  - View parent hierarchy
  - View child hierarchy
- Link objects as parents with observer rights only ([#768](https://github.com/cckssr/NextLaBIS/issues/768))
- Suggest specific objects as parents ([#770](https://github.com/cckssr/NextLaBIS/issues/770))
- Copy empty fields from a parent object ([#771](https://github.com/cckssr/NextLaBIS/issues/771))
- Manage container-component relationships ([#144](https://github.com/cckssr/NextLaBIS/issues/144))
  - Assign object to container
  - Add components to object
  - Remove components
- Relationship annotations (quality, metadata on links) ([#145](https://github.com/cckssr/NextLaBIS/issues/145))
- Freeze object (admin) ([#146](https://github.com/cckssr/NextLaBIS/issues/146))
  - Freeze for components
  - Freeze for children
  - Freeze for parents
  - Freeze for datasets
- Search objects by type, properties, relationships, space, project ([#147](https://github.com/cckssr/NextLaBIS/issues/147))
- Batch object operations ([#148](https://github.com/cckssr/NextLaBIS/issues/148))
- Pagination through object tables ([#149](https://github.com/cckssr/NextLaBIS/issues/149))
- Object form with sections and dynamic property layout ([#150](https://github.com/cckssr/NextLaBIS/issues/150))
- Auto-save support on object forms ([#151](https://github.com/cckssr/NextLaBIS/issues/151))
- Show in project overview toggle ([#152](https://github.com/cckssr/NextLaBIS/issues/152))

### 3.5 Datasets

- List datasets (within object, collection, or globally) ([#153](https://github.com/cckssr/NextLaBIS/issues/153))
- Create dataset (code, type, object/collection assignment) ([#154](https://github.com/cckssr/NextLaBIS/issues/154))
- Edit dataset properties ([#155](https://github.com/cckssr/NextLaBIS/issues/155))
- Delete dataset (trackable, goes to trash) ([#156](https://github.com/cckssr/NextLaBIS/issues/156))
- View dataset details (properties, files, metadata) ([#157](https://github.com/cckssr/NextLaBIS/issues/157))
- Dataset kinds ([#632](https://github.com/cckssr/NextLaBIS/issues/632)):
  - Physical datasets (files stored in DSS)
  - Link datasets (external references)
  - Container datasets (grouping)
- Manage parent-child relationships for datasets ([#158](https://github.com/cckssr/NextLaBIS/issues/158))
- Manage container-component relationships for datasets ([#159](https://github.com/cckssr/NextLaBIS/issues/159))
- Archive dataset ([#160](https://github.com/cckssr/NextLaBIS/issues/160))
- Unarchive dataset ([#161](https://github.com/cckssr/NextLaBIS/issues/161))
- Lock/unlock dataset ([#162](https://github.com/cckssr/NextLaBIS/issues/162))
- View archive status (available, archived, archive pending, unarchive pending) ([#163](https://github.com/cckssr/NextLaBIS/issues/163))
- Freeze dataset ([#164](https://github.com/cckssr/NextLaBIS/issues/164))
  - Freeze for children
  - Freeze for parents
  - Freeze for components
  - Freeze for containers
- Search datasets by type, properties, object, collection ([#165](https://github.com/cckssr/NextLaBIS/issues/165))
- View dataset registration/modification metadata ([#166](https://github.com/cckssr/NextLaBIS/issues/166))

### 3.6 Materials (Legacy)

- ~~List materials~~
- ~~Create material (code, type)~~
- ~~Edit material properties~~
- ~~Delete material~~
- ~~Search materials~~
- ~~Material property references in other entities~~

## 4. FILE MANAGEMENT

Epic: [#64](https://github.com/cckssr/NextLaBIS/issues/64)

### 4.1 File Browser

- Browse files within a dataset (directory tree) ([#167](https://github.com/cckssr/NextLaBIS/issues/167))
- View file metadata (size, type, modification date) ([#168](https://github.com/cckssr/NextLaBIS/issues/168))
- File type detection and icon display ([#169](https://github.com/cckssr/NextLaBIS/issues/169))
- Grid view and list view modes ([#170](https://github.com/cckssr/NextLaBIS/issues/170))
- Sort files by name, size, date, type ([#171](https://github.com/cckssr/NextLaBIS/issues/171))
- Filter files within dataset ([#172](https://github.com/cckssr/NextLaBIS/issues/172))

### 4.2 File Download

- Single file download ([#173](https://github.com/cckssr/NextLaBIS/issues/173))
- Multiple file download as ZIP ([#174](https://github.com/cckssr/NextLaBIS/issues/174))
- Download entire dataset as ZIP ([#175](https://github.com/cckssr/NextLaBIS/issues/175))
- Download progress tracking ([#176](https://github.com/cckssr/NextLaBIS/issues/176))
- Download cancellation ([#177](https://github.com/cckssr/NextLaBIS/issues/177))
- Retry on failure ([#178](https://github.com/cckssr/NextLaBIS/issues/178))
- Fast download (optimized bulk download) ([#179](https://github.com/cckssr/NextLaBIS/issues/179))
- Streaming download for large files ([#180](https://github.com/cckssr/NextLaBIS/issues/180))

### 4.3 File Upload

- Upload files to dataset ([#181](https://github.com/cckssr/NextLaBIS/issues/181))
- Drag-and-drop upload ([#182](https://github.com/cckssr/NextLaBIS/issues/182))
- Browse & select files ([#183](https://github.com/cckssr/NextLaBIS/issues/183))
- Multiple file upload ([#184](https://github.com/cckssr/NextLaBIS/issues/184))
- Upload progress tracking ([#185](https://github.com/cckssr/NextLaBIS/issues/185))
- File conflict detection (overwrite confirmation) ([#186](https://github.com/cckssr/NextLaBIS/issues/186))
- Session workspace (temporary upload area) ([#187](https://github.com/cckssr/NextLaBIS/issues/187))
- Auto-upload on dataset creation ([#188](https://github.com/cckssr/NextLaBIS/issues/188))

### 4.4 File Preview

- Image preview (PNG, JPG, GIF, SVG, TIFF) ([#189](https://github.com/cckssr/NextLaBIS/issues/189))
- PDF preview ([#190](https://github.com/cckssr/NextLaBIS/issues/190))
- Text/code file preview with syntax highlighting ([#191](https://github.com/cckssr/NextLaBIS/issues/191))
- CSV/TSV tabular preview ([#192](https://github.com/cckssr/NextLaBIS/issues/192))
- HDF5 file content browsing ([#193](https://github.com/cckssr/NextLaBIS/issues/193))
- Video preview (MP4, AVI, MOV) ([#194](https://github.com/cckssr/NextLaBIS/issues/194))
- Audio preview (MP3, WAV) ([#195](https://github.com/cckssr/NextLaBIS/issues/195))

---

## 5. PROPERTY SYSTEM

Epic: [#65](https://github.com/cckssr/NextLaBIS/issues/65)

### 5.1 Property Types

- View all property types ([#196](https://github.com/cckssr/NextLaBIS/issues/196))
- Create property type ([#197](https://github.com/cckssr/NextLaBIS/issues/197))
  - Code and label
  - Description
  - Data type selection:
    - VARCHAR (short text)
    - MULTILINE_VARCHAR (long text)
    - BOOLEAN
    - INTEGER
    - REAL (decimal)
    - TIMESTAMP (date/time)
    - CONTROLLEDVOCABULARY (dropdown)
    - MATERIAL (material reference, legacy)
    - OBJECT (OBJECT reference)
    - HYPERLINK (URL)
    - XML
    - JSON
  - Vocabulary assignment (for CONTROLLEDVOCABULARY type)
  - Validation constraints (min, max, regex pattern)
- Edit property type ([#198](https://github.com/cckssr/NextLaBIS/issues/198))
- Delete property type ([#199](https://github.com/cckssr/NextLaBIS/issues/199))
- Search property types ([#200](https://github.com/cckssr/NextLaBIS/issues/200))

### 5.2 Property Assignment to Entity Types

- Assign property to entity type ([#201](https://github.com/cckssr/NextLaBIS/issues/201))
- Set mandatory/optional ([#202](https://github.com/cckssr/NextLaBIS/issues/202))
- Set show in edit view ([#203](https://github.com/cckssr/NextLaBIS/issues/203))
- Set section name (group properties into sections) ([#204](https://github.com/cckssr/NextLaBIS/issues/204))
- Set ordinal (display order) ([#205](https://github.com/cckssr/NextLaBIS/issues/205))
- Reorder properties ([#206](https://github.com/cckssr/NextLaBIS/issues/206))
- Remove property from entity type ([#207](https://github.com/cckssr/NextLaBIS/issues/207))
- Semantic annotations per property assignment ([#208](https://github.com/cckssr/NextLaBIS/issues/208))

### 5.3 Property Rendering in Forms

- Text input fields ([#209](https://github.com/cckssr/NextLaBIS/issues/209))
- Multiline text areas ([#210](https://github.com/cckssr/NextLaBIS/issues/210))
- Rich text editor (CKEditor/equivalent) for multiline with formatting ([#211](https://github.com/cckssr/NextLaBIS/issues/211))
- Date/time pickers ([#212](https://github.com/cckssr/NextLaBIS/issues/212))
- Dropdown selects (for controlled vocabularies) ([#213](https://github.com/cckssr/NextLaBIS/issues/213))
- Boolean toggles/switches ([#214](https://github.com/cckssr/NextLaBIS/issues/214))
- Numeric inputs (integer and decimal) ([#215](https://github.com/cckssr/NextLaBIS/issues/215))
- Hyperlink fields ([#216](https://github.com/cckssr/NextLaBIS/issues/216))
- Object picker/reference fields ([#217](https://github.com/cckssr/NextLaBIS/issues/217))
- Material picker/reference fields ([#218](https://github.com/cckssr/NextLaBIS/issues/218))
- JSON editor ([#219](https://github.com/cckssr/NextLaBIS/issues/219))
- XML editor ([#220](https://github.com/cckssr/NextLaBIS/issues/220))
- Dynamic rendering based on property type configuration ([#221](https://github.com/cckssr/NextLaBIS/issues/221))

---

## 6. TYPE MANAGEMENT

Epic: [#66](https://github.com/cckssr/NextLaBIS/issues/66)

### 6.1 Object Types (Object Types)

- List all object types ([#222](https://github.com/cckssr/NextLaBIS/issues/222))
- Create object type (code, description, validation plugin, auto-generated codes) ([#223](https://github.com/cckssr/NextLaBIS/issues/223))
- Edit object type ([#224](https://github.com/cckssr/NextLaBIS/issues/224))
- Delete object type ([#225](https://github.com/cckssr/NextLaBIS/issues/225))
- Manage assigned properties (add, remove, reorder, configure) ([#226](https://github.com/cckssr/NextLaBIS/issues/226))
- Manage sections (group properties into visual sections) ([#227](https://github.com/cckssr/NextLaBIS/issues/227))
- Preview form layout ([#228](https://github.com/cckssr/NextLaBIS/issues/228))
- Semantic annotations on object type ([#229](https://github.com/cckssr/NextLaBIS/issues/229))
- Assign to type group ([#230](https://github.com/cckssr/NextLaBIS/issues/230))

### 6.2 Collection Types (Collection Types)

- List all collection types ([#231](https://github.com/cckssr/NextLaBIS/issues/231))
- Create collection type ([#232](https://github.com/cckssr/NextLaBIS/issues/232))
- Edit collection type ([#233](https://github.com/cckssr/NextLaBIS/issues/233))
- Delete collection type ([#234](https://github.com/cckssr/NextLaBIS/issues/234))
- Manage assigned properties ([#235](https://github.com/cckssr/NextLaBIS/issues/235))
- Semantic annotations ([#236](https://github.com/cckssr/NextLaBIS/issues/236))

### 6.3 Dataset Types

- List all dataset types ([#633](https://github.com/cckssr/NextLaBIS/issues/633))
- Create dataset type ([#634](https://github.com/cckssr/NextLaBIS/issues/634))
- Edit dataset type ([#635](https://github.com/cckssr/NextLaBIS/issues/635))
- Delete dataset type ([#636](https://github.com/cckssr/NextLaBIS/issues/636))
- Manage assigned properties ([#637](https://github.com/cckssr/NextLaBIS/issues/637))

~~### 6.4 Material Types~~

- ~~List all material types~~
- ~~Create material type~~
- ~~Edit material type~~
- ~~Delete material type~~
- ~~Manage assigned properties~~

### 6.5 Type Groups

- List all type groups ([#237](https://github.com/cckssr/NextLaBIS/issues/237))
- Create type group ([#238](https://github.com/cckssr/NextLaBIS/issues/238))
- Edit type group ([#239](https://github.com/cckssr/NextLaBIS/issues/239))
- Delete type group ([#240](https://github.com/cckssr/NextLaBIS/issues/240))
- Assign/unassign entity types to groups ([#241](https://github.com/cckssr/NextLaBIS/issues/241))

### 6.6 Vocabulary Management

- List all vocabularies ([#247](https://github.com/cckssr/NextLaBIS/issues/247))
- Create vocabulary (code, description) ([#248](https://github.com/cckssr/NextLaBIS/issues/248))
- Edit vocabulary ([#249](https://github.com/cckssr/NextLaBIS/issues/249))
- Delete vocabulary ([#250](https://github.com/cckssr/NextLaBIS/issues/250))
- Manage vocabulary terms ([#638](https://github.com/cckssr/NextLaBIS/issues/638)):
  - Add term (code, label, description)
  - Edit term
  - Delete term
  - Reorder terms
  - Mark term as official
  - Mark term as internal (deprecated)
  - View term registrator and registration date

---

## 7. USER & ACCESS MANAGEMENT

Epic: [#67](https://github.com/cckssr/NextLaBIS/issues/67)

### 7.1 User Management

- List all users ([#251](https://github.com/cckssr/NextLaBIS/issues/251))
- Create user (userId, first name, last name, email) ([#252](https://github.com/cckssr/NextLaBIS/issues/252))
- Edit user profile ([#253](https://github.com/cckssr/NextLaBIS/issues/253))
- Deactivate/activate user ([#254](https://github.com/cckssr/NextLaBIS/issues/254))
- Delete user ([#255](https://github.com/cckssr/NextLaBIS/issues/255))
- View user's group memberships ([#256](https://github.com/cckssr/NextLaBIS/issues/256))
- View user's role assignments ([#257](https://github.com/cckssr/NextLaBIS/issues/257))
- Search users ([#258](https://github.com/cckssr/NextLaBIS/issues/258))
- Password reset (self and admin-triggered) ([#259](https://github.com/cckssr/NextLaBIS/issues/259))
- User profile page (self-service) ([#260](https://github.com/cckssr/NextLaBIS/issues/260))
  - Edit own profile information
  - Change password
  - Manage own API tokens

### 7.2 Authorization Groups

- List all groups ([#261](https://github.com/cckssr/NextLaBIS/issues/261))
- Create group (code, description) ([#262](https://github.com/cckssr/NextLaBIS/issues/262))
- Edit group ([#263](https://github.com/cckssr/NextLaBIS/issues/263))
- Delete group ([#264](https://github.com/cckssr/NextLaBIS/issues/264))
- Add/remove users from group ([#265](https://github.com/cckssr/NextLaBIS/issues/265))
- View group members ([#266](https://github.com/cckssr/NextLaBIS/issues/266))
- View group role assignments ([#267](https://github.com/cckssr/NextLaBIS/issues/267))
- Search groups ([#268](https://github.com/cckssr/NextLaBIS/issues/268))

### 7.3 Role Assignments

- View all role assignments ([#269](https://github.com/cckssr/NextLaBIS/issues/269))
- Create role assignment ([#270](https://github.com/cckssr/NextLaBIS/issues/270))
  - Assign role to user or group
  - Role types: ADMIN, POWER_USER, USER, OBSERVER, ETL_SERVER
  - Scope levels: Instance, Space, Project
  - Space/project selector for scoped roles
- Edit role assignment ([#271](https://github.com/cckssr/NextLaBIS/issues/271))
- Delete role assignment ([#272](https://github.com/cckssr/NextLaBIS/issues/272))
- Rights checking (CREATE, UPDATE, DELETE per entity) ([#273](https://github.com/cckssr/NextLaBIS/issues/273))
- Display current user's effective permissions ([#274](https://github.com/cckssr/NextLaBIS/issues/274))

---

## 8. SEARCH & DISCOVERY

Epic: [#68](https://github.com/cckssr/NextLaBIS/issues/68)

### 8.1 Global Search

- Global search bar (search across all entity types) ([#275](https://github.com/cckssr/NextLaBIS/issues/275))
- Full-text search across all indexed entities ([#276](https://github.com/cckssr/NextLaBIS/issues/276))
- Search result grouping by entity type ([#277](https://github.com/cckssr/NextLaBIS/issues/277))
- Navigate to search results ([#278](https://github.com/cckssr/NextLaBIS/issues/278))
- Search suggestions / autocomplete ([#279](https://github.com/cckssr/NextLaBIS/issues/279))

### 8.2 Advanced Search

- Search by entity type (space, project, collection, object, dataset) ([#280](https://github.com/cckssr/NextLaBIS/issues/280))
- Search by code / permId / identifier ([#281](https://github.com/cckssr/NextLaBIS/issues/281))
- Search by property values (any property, specific property) ([#282](https://github.com/cckssr/NextLaBIS/issues/282))
- Search by string properties ([#283](https://github.com/cckssr/NextLaBIS/issues/283))
- Search by numeric properties (with comparison operators) ([#283](https://github.com/cckssr/NextLaBIS/issues/283))
- Search by boolean properties ([#283](https://github.com/cckssr/NextLaBIS/issues/283))
- Search by date properties (with date range) ([#283](https://github.com/cckssr/NextLaBIS/issues/283))
- Search by controlled vocabulary property ([#283](https://github.com/cckssr/NextLaBIS/issues/283))
- Search by object property (reference) ([#283](https://github.com/cckssr/NextLaBIS/issues/283))
- Search by registration date range ([#284](https://github.com/cckssr/NextLaBIS/issues/284))
- Search by modification date range ([#284](https://github.com/cckssr/NextLaBIS/issues/284))
- Search by registrator/modifier ([#285](https://github.com/cckssr/NextLaBIS/issues/285))
- Search by parent/child relationships ([#286](https://github.com/cckssr/NextLaBIS/issues/286))
- Search by container/component relationships ([#287](https://github.com/cckssr/NextLaBIS/issues/287))
- Search by collection/project/space ([#288](https://github.com/cckssr/NextLaBIS/issues/288))
- Search by tag ([#289](https://github.com/cckssr/NextLaBIS/issues/289))
- Combine criteria with AND/OR operators ([#290](https://github.com/cckssr/NextLaBIS/issues/290))
- Negate criteria (NOT) ([#291](https://github.com/cckssr/NextLaBIS/issues/291))
- Saved searches ([#292](https://github.com/cckssr/NextLaBIS/issues/292))
- Search history ([#293](https://github.com/cckssr/NextLaBIS/issues/293))

### 8.3 Search Domain Services

- Execute search domain services (external search integrations) ([#294](https://github.com/cckssr/NextLaBIS/issues/294))
- Display search domain results ([#295](https://github.com/cckssr/NextLaBIS/issues/295))

---

## 9. DATA GRIDS & TABLES

Epic: [#69](https://github.com/cckssr/NextLaBIS/issues/69)

- Display entities in sortable data grids ([#296](https://github.com/cckssr/NextLaBIS/issues/296))
- Column management ([#639](https://github.com/cckssr/NextLaBIS/issues/639)):
  - Show/hide columns
  - Reorder columns
  - Resize columns
  - Save column preferences per user
- Filtering ([#640](https://github.com/cckssr/NextLaBIS/issues/640)):
  - Filter by column values
  - Multi-criteria filtering
  - Global filter across all visible columns
  - Save filter preferences
- Sorting ([#641](https://github.com/cckssr/NextLaBIS/issues/641)):
  - Sort by any column
  - Multi-column sorting
  - Ascending/descending toggle
- Selection ([#642](https://github.com/cckssr/NextLaBIS/issues/642)):
  - Single row selection
  - Multi-row selection (checkboxes)
  - Select all
  - Bulk operations on selected rows
- Pagination ([#643](https://github.com/cckssr/NextLaBIS/issues/643)):
  - Configurable page size
  - Page navigation
  - Total count display
- Export grid data ([#644](https://github.com/cckssr/NextLaBIS/issues/644)):
  - Export to CSV
  - Export to TSV
  - Export filtered/sorted data
  - Export all columns or visible only
- Grid settings persistence (per user, per entity type) ([#297](https://github.com/cckssr/NextLaBIS/issues/297))

---

## 10. IMPORT & EXPORT

Epic: [#70](https://github.com/cckssr/NextLaBIS/issues/70)

### 10.1 Data Import

- General import (ImportData API) ([#298](https://github.com/cckssr/NextLaBIS/issues/298))
  - Update mode selection (ignore existing, update if exists, fail on existing)
  - File upload interface for import data
  - Import validation and error reporting
  - Import results display (success/error counts)
- Excel/XLS import (xls-import plugin) ([#299](https://github.com/cckssr/NextLaBIS/issues/299))
  - Upload XLS/XLSX file
  - Parse and preview import data
  - Map columns to entity properties
  - Bulk entity creation from spreadsheet
- CSV import ([#300](https://github.com/cckssr/NextLaBIS/issues/300))
- Custom import (dropbox-based) ([#301](https://github.com/cckssr/NextLaBIS/issues/301))
  - File upload to dropbox
  - Monitor import status

### 10.2 Data Export

- General export (ExportData API) ([#302](https://github.com/cckssr/NextLaBIS/issues/302))
- Hierarchical export (select entities and children) ([#303](https://github.com/cckssr/NextLaBIS/issues/303))
  - Export format selection: PDF, XLSX, JSON
  - Email-based delivery option
  - Import-compatible export mode
  - Select parent/child depth levels
- RO-Crate export ([#304](https://github.com/cckssr/NextLaBIS/issues/304))
  - Export datasets as RO-Crate packages
  - Include metadata and schema.org annotations
  - Async export with progress tracking
- RO-Crate import ([#305](https://github.com/cckssr/NextLaBIS/issues/305))
  - Import RO-Crate packages into openBIS
  - Validation report display
- Grid/table data export (CSV, TSV) ([#306](https://github.com/cckssr/NextLaBIS/issues/306))
- Query results export ([#307](https://github.com/cckssr/NextLaBIS/issues/307))
- Research collection export ([#308](https://github.com/cckssr/NextLaBIS/issues/308))
  - Submission type configuration
  - Retention period setting
  - Group-based filtering
- Zenodo integration ([#309](https://github.com/cckssr/NextLaBIS/issues/309))
  - Configure Zenodo API token
  - Publish data to Zenodo
  - Export metadata and files

---

## 11. TRASH & DELETION MANAGEMENT

Epic: [#71](https://github.com/cckssr/NextLaBIS/issues/71)

- View trashcan (all soft-deleted entities) ([#310](https://github.com/cckssr/NextLaBIS/issues/310))
- Display deletion details (entity type, code, date, user, reason) ([#311](https://github.com/cckssr/NextLaBIS/issues/311))
- Restore (revert) single deleted entity ([#312](https://github.com/cckssr/NextLaBIS/issues/312))
- Permanently delete single entity ([#313](https://github.com/cckssr/NextLaBIS/issues/313))
- Permanently delete with dependent entities (cascade) ([#314](https://github.com/cckssr/NextLaBIS/issues/314))
- Empty entire trashcan ([#315](https://github.com/cckssr/NextLaBIS/issues/315))
- Confirm permanent deletion with safety dialog ([#316](https://github.com/cckssr/NextLaBIS/issues/316))
- Search/filter within trash ([#317](https://github.com/cckssr/NextLaBIS/issues/317))
- Deletion reason input on delete ([#318](https://github.com/cckssr/NextLaBIS/issues/318))

---

## 12. HISTORY & AUDIT

Epic: [#72](https://github.com/cckssr/NextLaBIS/issues/72)

### 12.1 Entity History

- View change history for any entity ([#319](https://github.com/cckssr/NextLaBIS/issues/319))
- Property change history (old value -> new value) ([#320](https://github.com/cckssr/NextLaBIS/issues/320))
- Relationship change history (parents, children, container) ([#321](https://github.com/cckssr/NextLaBIS/issues/321))
- Space/project/collection assignment history ([#322](https://github.com/cckssr/NextLaBIS/issues/322))
- User attribution for each change ([#323](https://github.com/cckssr/NextLaBIS/issues/323))
- Timestamp for each change ([#324](https://github.com/cckssr/NextLaBIS/issues/324))
- Version comparison ([#325](https://github.com/cckssr/NextLaBIS/issues/325))

### 12.2 Deletion History

- View log of all deletion events ([#326](https://github.com/cckssr/NextLaBIS/issues/326))
- Filter by entity type, date range, user ([#327](https://github.com/cckssr/NextLaBIS/issues/327))
- Grid display with entity type, code, deletion date, user, reason ([#328](https://github.com/cckssr/NextLaBIS/issues/328))

### 12.3 Freezing History

- View log of all freezing events ([#329](https://github.com/cckssr/NextLaBIS/issues/329))
- Grid display with entity type, code, freeze date, user ([#330](https://github.com/cckssr/NextLaBIS/issues/330))

### 12.4 Event Log

- Search events (deletion, movement, etc.) ([#331](https://github.com/cckssr/NextLaBIS/issues/331))
- Event details (entity, type, timestamp, user, reason) ([#332](https://github.com/cckssr/NextLaBIS/issues/332))

---

## 13. PLUGINS & SCRIPTING

Epic: [#73](https://github.com/cckssr/NextLaBIS/issues/73)

### 13.1 Dynamic Property Plugins

- List all dynamic property plugins ([#333](https://github.com/cckssr/NextLaBIS/issues/333))
- Create plugin (name, description, script) ([#334](https://github.com/cckssr/NextLaBIS/issues/334))
- Edit plugin script (Jython code editor with syntax highlighting) ([#335](https://github.com/cckssr/NextLaBIS/issues/335))
- Delete plugin ([#336](https://github.com/cckssr/NextLaBIS/issues/336))
- Test/evaluate plugin with parameters ([#337](https://github.com/cckssr/NextLaBIS/issues/337))
- View evaluation results ([#338](https://github.com/cckssr/NextLaBIS/issues/338))
- Assign plugin to entity type properties ([#339](https://github.com/cckssr/NextLaBIS/issues/339))

### 13.2 Entity Validation Plugins

- List all validation plugins ([#340](https://github.com/cckssr/NextLaBIS/issues/340))
- Create validation plugin ([#341](https://github.com/cckssr/NextLaBIS/issues/341))
- Edit validation plugin script ([#342](https://github.com/cckssr/NextLaBIS/issues/342))
- Delete validation plugin ([#343](https://github.com/cckssr/NextLaBIS/issues/343))
- Test/evaluate validation plugin ([#344](https://github.com/cckssr/NextLaBIS/issues/344))
- Assign to entity types ([#345](https://github.com/cckssr/NextLaBIS/issues/345))

### 13.3 Custom AS Services

- List available custom AS services ([#346](https://github.com/cckssr/NextLaBIS/issues/346))
- Execute custom AS service with parameters ([#347](https://github.com/cckssr/NextLaBIS/issues/347))
- Display service execution results ([#348](https://github.com/cckssr/NextLaBIS/issues/348))

### 13.4 Aggregation Services

- List available aggregation services ([#349](https://github.com/cckssr/NextLaBIS/issues/349))
- Execute aggregation service with parameters ([#350](https://github.com/cckssr/NextLaBIS/issues/350))
- Display results as table ([#351](https://github.com/cckssr/NextLaBIS/issues/351))

### 13.5 Reporting Services

- List available reporting services ([#352](https://github.com/cckssr/NextLaBIS/issues/352))
- Execute reporting service with parameters ([#353](https://github.com/cckssr/NextLaBIS/issues/353))
- Display report as table ([#354](https://github.com/cckssr/NextLaBIS/issues/354))

### 13.6 Processing Services

- List available processing services ([#355](https://github.com/cckssr/NextLaBIS/issues/355))
- Execute processing service on selected datasets ([#356](https://github.com/cckssr/NextLaBIS/issues/356))
- Track processing status (async) ([#357](https://github.com/cckssr/NextLaBIS/issues/357))

---

## 14. QUERY SYSTEM

Epic: [#74](https://github.com/cckssr/NextLaBIS/issues/74)

- List all saved queries ([#358](https://github.com/cckssr/NextLaBIS/issues/358))
- Create query (name, description, SQL, database selection) ([#359](https://github.com/cckssr/NextLaBIS/issues/359))
- Edit query ([#360](https://github.com/cckssr/NextLaBIS/issues/360))
- Delete query ([#361](https://github.com/cckssr/NextLaBIS/issues/361))
- SQL editor with syntax highlighting ([#362](https://github.com/cckssr/NextLaBIS/issues/362))
- Define query parameters (name, type, description) ([#363](https://github.com/cckssr/NextLaBIS/issues/363))
- Execute query with parameter input form ([#364](https://github.com/cckssr/NextLaBIS/issues/364))
- Display results in data grid ([#365](https://github.com/cckssr/NextLaBIS/issues/365))
- Paginate query results ([#366](https://github.com/cckssr/NextLaBIS/issues/366))
- Sort query results by column ([#367](https://github.com/cckssr/NextLaBIS/issues/367))
- Export query results (CSV, TSV) ([#368](https://github.com/cckssr/NextLaBIS/issues/368))
- Direct SQL execution (admin only) ([#369](https://github.com/cckssr/NextLaBIS/issues/369))

---

## 15. STORAGE MANAGEMENT (LIMS)

Epic: [#75](https://github.com/cckssr/NextLaBIS/issues/75)

- Storage browser (hierarchical storage visualization) ([#370](https://github.com/cckssr/NextLaBIS/issues/370))
- Define storage units (freezers, racks, shelves, boxes) ([#371](https://github.com/cckssr/NextLaBIS/issues/371))
- Grid-based storage layout visualization (rack positions, box positions) ([#372](https://github.com/cckssr/NextLaBIS/issues/372))
- Assign objects to storage positions ([#373](https://github.com/cckssr/NextLaBIS/issues/373))
- Drag-and-drop object placement in storage grid ([#374](https://github.com/cckssr/NextLaBIS/issues/374))
- View object at position (click to navigate) ([#375](https://github.com/cckssr/NextLaBIS/issues/375))
- Storage position validation (detect conflicts/duplicates) ([#376](https://github.com/cckssr/NextLaBIS/issues/376))
- Multiple storage property groups per object ([#377](https://github.com/cckssr/NextLaBIS/issues/377))
- Box management within storage units ([#378](https://github.com/cckssr/NextLaBIS/issues/378))
- User assignment to storage positions ([#379](https://github.com/cckssr/NextLaBIS/issues/379))
- Print storage labels ([#380](https://github.com/cckssr/NextLaBIS/issues/380))

---

## 16. ELN-SPECIFIC FEATURES

Epic: [#76](https://github.com/cckssr/NextLaBIS/issues/76)

### 16.1 Lab Notebook Interface

- Dedicated lab notebook browsing mode ([#381](https://github.com/cckssr/NextLaBIS/issues/381))
- Space > Project > Collection hierarchy for organizing notebooks ([#382](https://github.com/cckssr/NextLaBIS/issues/382))
- Rich text editor for collection notes (CKEditor or equivalent) ([#383](https://github.com/cckssr/NextLaBIS/issues/383))
  - Text formatting (bold, italic, headers, lists)
  - Greek character insertion (scientific notation)
  - Image embedding
  - Table creation
  - Code blocks
  - Link insertion
- Insert a link to an object in rich text ([#769](https://github.com/cckssr/NextLaBIS/issues/769))
- Comments system on entities ([#384](https://github.com/cckssr/NextLaBIS/issues/384))
  - Add timestamped comments
  - View comment thread
  - User attribution

### 16.2 Templates

- Template types for entity creation ([#385](https://github.com/cckssr/NextLaBIS/issues/385))
- ELN master data initialization ([#386](https://github.com/cckssr/NextLaBIS/issues/386))
- Pre-defined object type configurations for common lab workflows ([#387](https://github.com/cckssr/NextLaBIS/issues/387))

### 16.3 Drawing Board / Sketches

- Canvas-based drawing tool ([#388](https://github.com/cckssr/NextLaBIS/issues/388))
- Create and save sketches/diagrams ([#389](https://github.com/cckssr/NextLaBIS/issues/389))
- Attach drawings to collections/objects ([#390](https://github.com/cckssr/NextLaBIS/issues/390))

### 16.4 Free-Form Tables

- Create custom tables within entities ([#391](https://github.com/cckssr/NextLaBIS/issues/391))
- Dynamically add rows and columns ([#392](https://github.com/cckssr/NextLaBIS/issues/392))
- Edit cell values inline ([#393](https://github.com/cckssr/NextLaBIS/issues/393))
- Mini view and detailed view modes ([#394](https://github.com/cckssr/NextLaBIS/issues/394))
- JSON-based persistence ([#395](https://github.com/cckssr/NextLaBIS/issues/395))
- Spreadsheet-like editing (JExcel integration) ([#396](https://github.com/cckssr/NextLaBIS/issues/396))

### 16.5 Dilution Tables

- Dilution series calculation and management ([#397](https://github.com/cckssr/NextLaBIS/issues/397))
- Concentration tracking ([#398](https://github.com/cckssr/NextLaBIS/issues/398))

### 16.6 Barcode / QR Code Support

- Generate barcodes/QR codes for entities ([#399](https://github.com/cckssr/NextLaBIS/issues/399))
- Display barcodes in data grids ([#400](https://github.com/cckssr/NextLaBIS/issues/400))
- Scan barcodes with physical scanner (keyboard input) ([#401](https://github.com/cckssr/NextLaBIS/issues/401))
- Scan QR codes with camera ([#402](https://github.com/cckssr/NextLaBIS/issues/402))
- Look up entities by barcode scan ([#403](https://github.com/cckssr/NextLaBIS/issues/403))

---

## 17. PRODUCT ORDERING (LIMS)

Epic: [#77](https://github.com/cckssr/NextLaBIS/issues/77)

- Product catalog browsing ([#404](https://github.com/cckssr/NextLaBIS/issues/404))
- Create new product entries ([#405](https://github.com/cckssr/NextLaBIS/issues/405))
- Product fields: name, catalog number, provider/vendor, price, currency, quantity ([#406](https://github.com/cckssr/NextLaBIS/issues/406))
- Submit orders/requests ([#407](https://github.com/cckssr/NextLaBIS/issues/407))
- Order tracking ([#408](https://github.com/cckssr/NextLaBIS/issues/408))
- Auto-generate product codes ([#409](https://github.com/cckssr/NextLaBIS/issues/409))

---

## 18. JUPYTER NOTEBOOK INTEGRATION

Epic: [#78](https://github.com/cckssr/NextLaBIS/issues/78)

- Launch Jupyter notebooks from openBIS ([#410](https://github.com/cckssr/NextLaBIS/issues/410))
- Template-based notebook creation ([#411](https://github.com/cckssr/NextLaBIS/issues/411))
- Copy existing notebooks ([#412](https://github.com/cckssr/NextLaBIS/issues/412))
- Inject parameters/variables into notebooks ([#413](https://github.com/cckssr/NextLaBIS/issues/413))
- Link notebooks to datasets ([#414](https://github.com/cckssr/NextLaBIS/issues/414))
- Embedded Jupyter notebook viewer ([#415](https://github.com/cckssr/NextLaBIS/issues/415))
- Jupyter session management ([#416](https://github.com/cckssr/NextLaBIS/issues/416))
- Token-based authentication to Jupyter server ([#417](https://github.com/cckssr/NextLaBIS/issues/417))

---

## 19. IMAGING & VISUALIZATION

Epic: [#79](https://github.com/cckssr/NextLaBIS/issues/79)

### 19.1 Image Gallery

- Grid view of images in a dataset ([#418](https://github.com/cckssr/NextLaBIS/issues/418))
- Thumbnail generation and display ([#419](https://github.com/cckssr/NextLaBIS/issues/419))
- Image metadata display ([#420](https://github.com/cckssr/NextLaBIS/issues/420))
- Navigate between images (next/previous) ([#421](https://github.com/cckssr/NextLaBIS/issues/421))
- Image zoom controls ([#422](https://github.com/cckssr/NextLaBIS/issues/422))
- Slideshow mode ([#423](https://github.com/cckssr/NextLaBIS/issues/423))
- Editable image metadata ([#424](https://github.com/cckssr/NextLaBIS/issues/424))
- Semantic annotations on images ([#425](https://github.com/cckssr/NextLaBIS/issues/425))

### 19.2 Screening / Plate Management

- Plate listing (all plates, per collection) ([#426](https://github.com/cckssr/NextLaBIS/issues/426))
- Plate layout visualization (grid of wells) ([#427](https://github.com/cckssr/NextLaBIS/issues/427))
- Well detail view ([#428](https://github.com/cckssr/NextLaBIS/issues/428))
- Plate-well-material mapping ([#429](https://github.com/cckssr/NextLaBIS/issues/429))
- Image datasets per well ([#430](https://github.com/cckssr/NextLaBIS/issues/430))
  - Load well images (base64)
  - Multiple image channels
  - Multiple resolutions
  - Thumbnail previews
  - Physical thumbnails
  - Image representation format selection
- Feature vector analysis ([#431](https://github.com/cckssr/NextLaBIS/issues/431))
  - List available feature codes
  - Load feature vectors for wells
  - Feature vector visualization
  - Feature dataset references
- Collection-level image metadata ([#432](https://github.com/cckssr/NextLaBIS/issues/432))

### 19.3 Data Visualization

- Tabular data graph rendering ([#433](https://github.com/cckssr/NextLaBIS/issues/433))
- Image analysis graph reporting ([#434](https://github.com/cckssr/NextLaBIS/issues/434))
- Dataset image overview ([#435](https://github.com/cckssr/NextLaBIS/issues/435))
- Chart/graph generation from data ([#436](https://github.com/cckssr/NextLaBIS/issues/436))

---

## 20. DROPBOX MONITORING

Epic: [#80](https://github.com/cckssr/NextLaBIS/issues/80)

- Monitor incoming data directories (dropboxes) ([#437](https://github.com/cckssr/NextLaBIS/issues/437))
- Dashboard overview of dropbox status ([#438](https://github.com/cckssr/NextLaBIS/issues/438))
- Detailed import logs ([#439](https://github.com/cckssr/NextLaBIS/issues/439))
- Error tracking and reporting ([#440](https://github.com/cckssr/NextLaBIS/issues/440))
- View processing status per dropbox ([#441](https://github.com/cckssr/NextLaBIS/issues/441))

---

## 21. ARCHIVING MANAGEMENT

Epic: [#81](https://github.com/cckssr/NextLaBIS/issues/81)

- Archive helper workflow ([#442](https://github.com/cckssr/NextLaBIS/issues/442))
- Submit archive requests ([#443](https://github.com/cckssr/NextLaBIS/issues/443))
- Track archive status ([#444](https://github.com/cckssr/NextLaBIS/issues/444))
- Unarchive helper workflow ([#445](https://github.com/cckssr/NextLaBIS/issues/445))
- Submit unarchive requests ([#446](https://github.com/cckssr/NextLaBIS/issues/446))
- Track unarchive progress ([#447](https://github.com/cckssr/NextLaBIS/issues/447))
- View archive/unarchive queue ([#448](https://github.com/cckssr/NextLaBIS/issues/448))
- Bulk archive/unarchive operations ([#449](https://github.com/cckssr/NextLaBIS/issues/449))

---

## 22. SEMANTIC ANNOTATIONS

Epic: [#82](https://github.com/cckssr/NextLaBIS/issues/82)

- Add semantic annotations to entity types ([#450](https://github.com/cckssr/NextLaBIS/issues/450))
- Add semantic annotations to property assignments ([#451](https://github.com/cckssr/NextLaBIS/issues/451))
- Ontology predicate and descriptor fields ([#452](https://github.com/cckssr/NextLaBIS/issues/452))
- Annotation management interface (add, edit, delete) ([#453](https://github.com/cckssr/NextLaBIS/issues/453))
- Display annotations on type definitions ([#454](https://github.com/cckssr/NextLaBIS/issues/454))
- Display annotations on entity forms ([#455](https://github.com/cckssr/NextLaBIS/issues/455))
- Schema.org integration support ([#456](https://github.com/cckssr/NextLaBIS/issues/456))

---

## 23. TAGS / METAPROJECTS

Epic: [#83](https://github.com/cckssr/NextLaBIS/issues/83)

- Create tags ([#457](https://github.com/cckssr/NextLaBIS/issues/457))
- Assign tags to entities (objects, datasets, collections) ([#458](https://github.com/cckssr/NextLaBIS/issues/458))
- Remove tags from entities ([#459](https://github.com/cckssr/NextLaBIS/issues/459))
- Browse/filter entities by tag ([#460](https://github.com/cckssr/NextLaBIS/issues/460))
- Delete tags ([#461](https://github.com/cckssr/NextLaBIS/issues/461))
- Search by tag ([#462](https://github.com/cckssr/NextLaBIS/issues/462))

---

## 24. OPERATION EXECUTION (ASYNC)

Epic: [#84](https://github.com/cckssr/NextLaBIS/issues/84)

- Execute batch operations asynchronously ([#463](https://github.com/cckssr/NextLaBIS/issues/463))
- Track operation execution status ([#464](https://github.com/cckssr/NextLaBIS/issues/464))
- View operation results ([#465](https://github.com/cckssr/NextLaBIS/issues/465))
- Cancel pending operations ([#466](https://github.com/cckssr/NextLaBIS/issues/466))
- Operation execution history ([#467](https://github.com/cckssr/NextLaBIS/issues/467))
- Update operation execution details ([#468](https://github.com/cckssr/NextLaBIS/issues/468))

---

## 25. SERVER ADMINISTRATION

Epic: [#85](https://github.com/cckssr/NextLaBIS/issues/85)

### 25.1 Server Information

- Display server version and configuration ([#469](https://github.com/cckssr/NextLaBIS/issues/469))
- Display public server information (pre-login) ([#470](https://github.com/cckssr/NextLaBIS/issues/470))
- View data store information ([#471](https://github.com/cckssr/NextLaBIS/issues/471))
- Active users report ([#472](https://github.com/cckssr/NextLaBIS/issues/472))
  - Generate active user count
  - Send report via email

### 25.2 External Data Management Systems

- List external DMS ([#473](https://github.com/cckssr/NextLaBIS/issues/473))
- Create external DMS reference ([#474](https://github.com/cckssr/NextLaBIS/issues/474))
- Edit external DMS ([#475](https://github.com/cckssr/NextLaBIS/issues/475))
- Delete external DMS ([#476](https://github.com/cckssr/NextLaBIS/issues/476))

### 25.3 Data Store Management

- List data stores ([#477](https://github.com/cckssr/NextLaBIS/issues/477))
- View data store details ([#478](https://github.com/cckssr/NextLaBIS/issues/478))
- Command queue monitoring ([#479](https://github.com/cckssr/NextLaBIS/issues/479))

---

## 26. FORMS & INPUT VALIDATION

Epic: [#86](https://github.com/cckssr/NextLaBIS/issues/86)

### 26.1 Form Features

- View mode (read-only display) ([#480](https://github.com/cckssr/NextLaBIS/issues/480))
- Edit mode (inline editing) ([#481](https://github.com/cckssr/NextLaBIS/issues/481))
- Create mode (new entity form) ([#482](https://github.com/cckssr/NextLaBIS/issues/482))
- Auto-save with dirty state detection ([#483](https://github.com/cckssr/NextLaBIS/issues/483))
- Form validation (real-time feedback) ([#484](https://github.com/cckssr/NextLaBIS/issues/484))
  - Required field validation
  - Data type validation
  - Custom validation rules (via plugins)
  - Regex pattern validation
  - Min/max value validation
- Conflict detection (concurrent edits) ([#485](https://github.com/cckssr/NextLaBIS/issues/485))
- Conflict resolution dialog ([#486](https://github.com/cckssr/NextLaBIS/issues/486))
- Unsaved changes warning on navigation ([#487](https://github.com/cckssr/NextLaBIS/issues/487))
- Form reset/cancel ([#488](https://github.com/cckssr/NextLaBIS/issues/488))

### 26.2 Dialog System

- Confirmation dialogs (delete, move, archive) ([#489](https://github.com/cckssr/NextLaBIS/issues/489))
- Input dialogs (move entity, set parameters) ([#490](https://github.com/cckssr/NextLaBIS/issues/490))
- Result dialogs (operation success/failure) ([#491](https://github.com/cckssr/NextLaBIS/issues/491))
- Error detail dialogs ([#492](https://github.com/cckssr/NextLaBIS/issues/492))
- File management dialogs (upload, download, conflict) ([#493](https://github.com/cckssr/NextLaBIS/issues/493))

---

## 27. NOTIFICATIONS & FEEDBACK

Epic: [#87](https://github.com/cckssr/NextLaBIS/issues/87)

- Toast notifications (success, error, warning, info) ([#494](https://github.com/cckssr/NextLaBIS/issues/494))
- Auto-dismiss or persistent notifications ([#495](https://github.com/cckssr/NextLaBIS/issues/495))
- Loading spinners for async operations ([#496](https://github.com/cckssr/NextLaBIS/issues/496))
- Progress bars for file uploads/downloads ([#497](https://github.com/cckssr/NextLaBIS/issues/497))
- Blocking overlay during critical operations ([#498](https://github.com/cckssr/NextLaBIS/issues/498))
- Error messages with details/stack traces ([#499](https://github.com/cckssr/NextLaBIS/issues/499))
- Operation success confirmation ([#500](https://github.com/cckssr/NextLaBIS/issues/500))

---

## 28. SETTINGS & PREFERENCES

Epic: [#88](https://github.com/cckssr/NextLaBIS/issues/88)

### 28.1 User Preferences

- Display settings (grid preferences, column visibility) ([#501](https://github.com/cckssr/NextLaBIS/issues/501))
- Default search configuration ([#502](https://github.com/cckssr/NextLaBIS/issues/502))
- Rich text editor preferences ([#503](https://github.com/cckssr/NextLaBIS/issues/503))
- Spreadsheet widget settings ([#504](https://github.com/cckssr/NextLaBIS/issues/504))
- Notification preferences ([#505](https://github.com/cckssr/NextLaBIS/issues/505))
- Semantic annotation visibility toggle ([#506](https://github.com/cckssr/NextLaBIS/issues/506))
- Inventory space configuration ([#507](https://github.com/cckssr/NextLaBIS/issues/507))

### 28.2 Instance Settings

- Application-wide display settings ([#508](https://github.com/cckssr/NextLaBIS/issues/508))
- Custom widget configuration ([#509](https://github.com/cckssr/NextLaBIS/issues/509))
- Group settings management ([#510](https://github.com/cckssr/NextLaBIS/issues/510))
- Space-specific settings ([#511](https://github.com/cckssr/NextLaBIS/issues/511))
- Feature flag configuration ([#512](https://github.com/cckssr/NextLaBIS/issues/512))
- Banner on every page, set by the operator ([#772](https://github.com/cckssr/NextLaBIS/issues/772))

### 28.3 WebApp Settings

- Per-application settings storage and retrieval ([#513](https://github.com/cckssr/NextLaBIS/issues/513))

---

## 29. PLUGIN-SPECIFIC FEATURES

Epic: [#89](https://github.com/cckssr/NextLaBIS/issues/89)

### 29.1 XLS Import Plugin

- Upload Excel files for bulk data import ([#514](https://github.com/cckssr/NextLaBIS/issues/514))
- Parse and validate spreadsheet data ([#515](https://github.com/cckssr/NextLaBIS/issues/515))
- Map spreadsheet columns to openBIS properties ([#516](https://github.com/cckssr/NextLaBIS/issues/516))
- Bulk create entities from spreadsheet ([#517](https://github.com/cckssr/NextLaBIS/issues/517))

### 29.2 Imaging Technology Plugin

- Image analysis pipeline ([#518](https://github.com/cckssr/NextLaBIS/issues/518))
- Feature extraction from images ([#519](https://github.com/cckssr/NextLaBIS/issues/519))
- Image processing services ([#520](https://github.com/cckssr/NextLaBIS/issues/520))
- Imaging-specific object/dataset handling ([#521](https://github.com/cckssr/NextLaBIS/issues/521))

### 29.3 Nanonis (SPM) Imaging Plugin

- Import scanning probe microscopy data ([#522](https://github.com/cckssr/NextLaBIS/issues/522))
- SPM file format support (Nanonis) ([#523](https://github.com/cckssr/NextLaBIS/issues/523))
- SPM data analysis tools ([#524](https://github.com/cckssr/NextLaBIS/issues/524))
- SPM data visualization ([#525](https://github.com/cckssr/NextLaBIS/issues/525))

### 29.4 Dataset Uploader Plugin

- Dedicated dataset upload API/service ([#526](https://github.com/cckssr/NextLaBIS/issues/526))
- File upload workflow ([#527](https://github.com/cckssr/NextLaBIS/issues/527))

### 29.5 Dataset File Search Plugin

- Full-text search within dataset files ([#528](https://github.com/cckssr/NextLaBIS/issues/528))
- File content indexing ([#529](https://github.com/cckssr/NextLaBIS/issues/529))

### 29.6 OpenBIS Sync Plugin

- Cross-instance data synchronization ([#530](https://github.com/cckssr/NextLaBIS/issues/530))
- Resource-sync protocol support ([#531](https://github.com/cckssr/NextLaBIS/issues/531))
- Sync status monitoring ([#532](https://github.com/cckssr/NextLaBIS/issues/532))

---

## 30. EXTERNAL DATA & INTEGRATION

Epic: [#90](https://github.com/cckssr/NextLaBIS/issues/90)

### 30.1 External Data Repositories

- Link datasets to external locations ([#533](https://github.com/cckssr/NextLaBIS/issues/533))
- External DMS management ([#534](https://github.com/cckssr/NextLaBIS/issues/534))
- Content copy tracking ([#535](https://github.com/cckssr/NextLaBIS/issues/535))

### 30.2 Git Integration (obis CLI support)

- Git-backed dataset management ([#536](https://github.com/cckssr/NextLaBIS/issues/536))
- Git-annex large file support ([#537](https://github.com/cckssr/NextLaBIS/issues/537))
- Repository initialization and configuration ([#538](https://github.com/cckssr/NextLaBIS/issues/538))
- Dataset cloning and syncing ([#539](https://github.com/cckssr/NextLaBIS/issues/539))

### 30.3 Research Collection / Publication

- Research collection management ([#540](https://github.com/cckssr/NextLaBIS/issues/540))
- Submission type configuration ([#541](https://github.com/cckssr/NextLaBIS/issues/541))
- Retention period settings ([#542](https://github.com/cckssr/NextLaBIS/issues/542))
- Zenodo publication integration ([#543](https://github.com/cckssr/NextLaBIS/issues/543))
- DOI assignment support ([#544](https://github.com/cckssr/NextLaBIS/issues/544))

---

## 31. CHAT / AI ASSISTANT

Epic: [#91](https://github.com/cckssr/NextLaBIS/issues/91)

- Contextual help assistant ([#545](https://github.com/cckssr/NextLaBIS/issues/545))
- Ask questions about UI features ([#546](https://github.com/cckssr/NextLaBIS/issues/546))
- Session-based conversations ([#547](https://github.com/cckssr/NextLaBIS/issues/547))
- Intelligent guidance ([#548](https://github.com/cckssr/NextLaBIS/issues/548))

---

## 32. MOVE OPERATIONS

Epic: [#92](https://github.com/cckssr/NextLaBIS/issues/92)

- Move object between spaces/projects/collections ([#549](https://github.com/cckssr/NextLaBIS/issues/549))
- Move collection between projects ([#550](https://github.com/cckssr/NextLaBIS/issues/550))
- Move project between spaces ([#551](https://github.com/cckssr/NextLaBIS/issues/551))
- Cross-hierarchy relocation ([#552](https://github.com/cckssr/NextLaBIS/issues/552))
- Parent reference update on move ([#553](https://github.com/cckssr/NextLaBIS/issues/553))
- Move confirmation dialog ([#554](https://github.com/cckssr/NextLaBIS/issues/554))
- Bulk move operations ([#555](https://github.com/cckssr/NextLaBIS/issues/555))

---

## 33. HIERARCHY VISUALIZATION

Epic: [#93](https://github.com/cckssr/NextLaBIS/issues/93)

- Parent-child relationship tree view ([#556](https://github.com/cckssr/NextLaBIS/issues/556))
- Expandable/collapsible hierarchy ([#557](https://github.com/cckssr/NextLaBIS/issues/557))
- Hierarchy filter by entity type ([#558](https://github.com/cckssr/NextLaBIS/issues/558))
- Hierarchy depth control ([#559](https://github.com/cckssr/NextLaBIS/issues/559))
- Navigate to any entity in hierarchy ([#560](https://github.com/cckssr/NextLaBIS/issues/560))

---

## 34. PRINT FUNCTIONALITY

Epic: [#94](https://github.com/cckssr/NextLaBIS/issues/94)

- Print entity details ([#561](https://github.com/cckssr/NextLaBIS/issues/561))
- Print object lists ([#562](https://github.com/cckssr/NextLaBIS/issues/562))
- Print storage labels ([#563](https://github.com/cckssr/NextLaBIS/issues/563))
- Print barcodes/QR codes ([#564](https://github.com/cckssr/NextLaBIS/issues/564))
- Print-friendly formatting ([#565](https://github.com/cckssr/NextLaBIS/issues/565))

---

## 35. THEMING & ACCESSIBILITY

Epic: [#95](https://github.com/cckssr/NextLaBIS/issues/95)

- Material Design / consistent component library ([#566](https://github.com/cckssr/NextLaBIS/issues/566))
- Light mode ([#567](https://github.com/cckssr/NextLaBIS/issues/567))
- Dark mode ([#568](https://github.com/cckssr/NextLaBIS/issues/568))
- Keyboard navigation support ([#569](https://github.com/cckssr/NextLaBIS/issues/569))
- Screen reader support (ARIA labels) ([#570](https://github.com/cckssr/NextLaBIS/issues/570))
- Focus management ([#571](https://github.com/cckssr/NextLaBIS/issues/571))
- High contrast mode ([#572](https://github.com/cckssr/NextLaBIS/issues/572))

---

## 36. IDENTIFIER & CODE MANAGEMENT

Epic: [#96](https://github.com/cckssr/NextLaBIS/issues/96)

- Auto-generate permanent IDs (permId) ([#573](https://github.com/cckssr/NextLaBIS/issues/573))
- Auto-generate entity codes (with prefix) ([#574](https://github.com/cckssr/NextLaBIS/issues/574))
- Hierarchical identifier display (/SPACE/PROJECT/SAMPLE) ([#575](https://github.com/cckssr/NextLaBIS/issues/575))
- Copy identifier/permId to clipboard ([#576](https://github.com/cckssr/NextLaBIS/issues/576))
- Navigate by identifier ([#577](https://github.com/cckssr/NextLaBIS/issues/577))

---

## 37. ATTACHMENT MANAGEMENT (LEGACY)

Epic: [#97](https://github.com/cckssr/NextLaBIS/issues/97)

- Upload attachments to entities (collections, objects, projects) ([#578](https://github.com/cckssr/NextLaBIS/issues/578))
- Download attachments ([#579](https://github.com/cckssr/NextLaBIS/issues/579))
- View attachment list ([#580](https://github.com/cckssr/NextLaBIS/issues/580))
- Delete attachments ([#581](https://github.com/cckssr/NextLaBIS/issues/581))
- Attachment versioning ([#582](https://github.com/cckssr/NextLaBIS/issues/582))

---

## 38. OBJECT KIND MODIFICATION TRACKING

Epic: [#98](https://github.com/cckssr/NextLaBIS/issues/98)

- Track modifications by object kind (entity type) ([#583](https://github.com/cckssr/NextLaBIS/issues/583))
- Last modification timestamp per kind ([#584](https://github.com/cckssr/NextLaBIS/issues/584))
- Use for cache invalidation / incremental loading ([#585](https://github.com/cckssr/NextLaBIS/issues/585))

---

## 39. ADVANCED FEATURES

Epic: [#99](https://github.com/cckssr/NextLaBIS/issues/99)

- TipTap / modern rich text editor with collaboration ([#586](https://github.com/cckssr/NextLaBIS/issues/586))
  - Real-time collaborative editing ([#587](https://github.com/cckssr/NextLaBIS/issues/587))
  - Saving / history checkpoints / enabling ([#588](https://github.com/cckssr/NextLaBIS/issues/588))
- Quick data visualizations (charts, graphs) ([#589](https://github.com/cckssr/NextLaBIS/issues/589))

---

## Requests from the openBIS community

Requests from the [community forum](https://community.openbis.ch/) that have no feature issue, with the answer for NextLaBIS. Requests that become features are linked in their issue instead.

| Request | Answer |
| --- | --- |
| [Find a space among hundreds, also by a part of its name](https://community.openbis.ch/t/cannot-find-space-of-a-dataset/840) | Covered by the filter of the [navigation tree](modules/shell.md) |
| [Keep the order of vocabulary terms](https://community.openbis.ch/t/question-about-control-vocabulary-order-in-openbis/552) | Covered: terms have the order defined in openBIS |
| [Do not lose entries when switching tabs](https://community.openbis.ch/t/20-10-12-2-bugs/538) | Covered by the local drafts of the [entity form](modules/properties.md) |
| [Type on Android tablets](https://community.openbis.ch/t/20-10-12-2-bugs/538), where the keyboard closes at once in the ELN with Chrome | To be tested on a device |
| [Users as a property data type](https://community.openbis.ch/t/user-object-type/422) | Not planned: needs a new data type in openBIS |
| [Booking of equipment](https://community.openbis.ch/t/sop-checklist-equipment-booking/466) | Not planned: a separate product |

---

## Summary Statistics

| Category                             | Feature Count |
| ------------------------------------ | ------------- |
| Authentication & Sessions            | 15            |
| Navigation & Layout                  | 25            |
| Core Entity CRUD (6 entity types)    | 80+           |
| File Management                      | 30            |
| Property System                      | 25            |
| Type Management                      | 35            |
| User & Access Management             | 30            |
| Search & Discovery                   | 30            |
| Data Grids & Tables                  | 20            |
| Import & Export                      | 25            |
| Trash & Deletion                     | 10            |
| History & Audit                      | 15            |
| Plugins & Scripting                  | 20            |
| Query System                         | 12            |
| Storage Management (LIMS)            | 12            |
| ELN-Specific Features                | 25            |
| Product Ordering                     | 6             |
| Jupyter Integration                  | 8             |
| Imaging & Visualization              | 25            |
| Dropbox Monitoring                   | 5             |
| Archiving                            | 8             |
| Semantic Annotations                 | 7             |
| Tags                                 | 6             |
| Async Operations                     | 6             |
| Server Administration                | 8             |
| Forms & Validation                   | 15            |
| Notifications & Feedback             | 7             |
| Settings & Preferences               | 12            |
| Plugin-Specific Features             | 12            |
| External Data & Integration          | 8             |
| Other (Move, Print, Hierarchy, etc.) | 20            |
| **TOTAL**                            | **~600+**     |
