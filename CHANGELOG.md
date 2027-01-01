# Changelog

Written by the workflow *Prepare release* from the titles of the merged PRs, see [Git and releases](docs/workflows/git-and-releases.md#releases).

## 0.1.0 (2027-01-01)

The first release of NextLaBIS, a web interface for openBIS 7 and the newest release of 20.10. It runs next to the official interfaces on the same data. The [installation guide](https://github.com/cckssr/NextLaBIS/blob/main/docs/operation/installation.md) describes how to install it.

This is an early version, marked as a pre-release. It changes real data in openBIS, with the rights of the user, so try it on a test server first. What is missing is in the [project status](https://github.com/cckssr/NextLaBIS/blob/main/docs/status.md#known-gaps).

### Features

- **Browse:** a navigation tree, tabs for several open pages, and pages for spaces, projects, collections, objects, and datasets.
- **Edit:** a field for every data type of openBIS, including links to other objects, rich text, and lists of values. Unsaved changes stay in the browser.
- **Organise:** create and duplicate objects, connect parents and children, and tag, comment, move, freeze, and delete.
- **Search:** quick search, filters, and an advanced search with nested conditions.
- **Files:** list files and download them one by one.
- **History:** the changes of an entity, and its state at an earlier time.

### Installation and branding

- A container image for x64 and ARM, and an archive that only needs Node.js.
- Colours, fonts, logo, and a notice to all users come from a [branding folder](https://github.com/cckssr/NextLaBIS/blob/main/docs/modules/branding.md), which an upgrade does not touch.
- Sign-in with the user name and password of openBIS. Single sign-on is not supported.

### Upgrade from 0.1.0-rc.1

Only the version changes. New settings such as `BRANDING_DIR` are optional; `compose.yaml` of this release shows how to pass the branding folder on.

## 0.1.0-rc.1 (2026-12-31)

### Features

- **infra:** Release packages and installation guide (#761)
- **infra:** Production build that runs on its own, without mock data (#760)
- **properties:** Edit the remaining multi-value properties (#753)
- **properties:** Edit multi-value vocabulary and object properties (#752)
- **properties:** Edit arrays as text (#751)
- **properties:** Show array and multi-value properties in a list field (#750)
- **search:** Add an advanced search with nested conditions (#765)
- **search:** Find exactly the text in quotes (#746)
- **search:** Search by parents and children, and exclude values (#745)
- **search:** Search in a space, project, or tag (#744)
- **search:** Filters for the search page (#743)
- **search:** Search page for all kinds of entities (#742)
- **auth:** Refuse unsupported openBIS versions at login (#740)
- **history:** Show the state at an earlier time and use its values (#739)
- **dashboard:** Show all spaces on demand (#733)
- **entities:** Move Edit into the header, next to the menu (#736)
- **entities:** Load long lists page by page (#731)
- **entities:** Freeze only the files of an object or collection (#729)
- **entities:** Move and delete entities (#728)
- **props:** Let the server search objects for OBJECT properties (#727)
- **api:** Create and duplicate entities in openBIS (#725)
- **entities:** Read and write comments (#723)
- **entities:** Menu with new child, duplicate, tags, and freeze (#724)
- **api:** Save changes in openBIS (#722)
- List and download files from openBIS (#721)
- **a11y:** Keep the focus in view and tell screen readers what changes (#717)
- **objects:** Edit parents and children (#718)
- **theme:** Calmer emphasis, and rights in the tooltip of roles (#719)
- **navigation:** Load the tree from openBIS (#716)
- **shell:** Error pages, loading states, and a log of the server (#715)
- **entities:** Show spaces, projects, collections, and datasets of openBIS (#714)
- **api:** Create the mock data on an openBIS test server (#712)
- **objects:** Show objects of an openBIS server (#711)
- **shell:** One-row header on phones and app title from the environment (#710)
- **auth:** Sign in with an openBIS account (#706)
- **api:** Read an object from openBIS 7 and 20.10 (#705)
- **entities:** Edit the description of spaces and projects (#708)
- **properties:** Rich text editor for Word Processor properties (#700)
- **entities:** Create projects and collections (#707)
- **entities:** Create and duplicate objects (#699)
- **shell:** Tabs for several open entity pages (#697)
- **shell:** Remove the inventory link and its placeholder page (#696)
- **shell:** Keep breadcrumbs in one line, with a menu for the levels above (#695)
- **shell:** Pages opened last, resizable navigation, and names in breadcrumbs (#693)
- **shell:** Show the navigation tree in the app (#691)
- **nav:** Navigation tree with shortened levels and full lists (#681)
- **props:** Leave out empty fields in view mode (#687)
- **props:** Fill the rows of the property form (#686)
- **entities:** Sections open and close with their heading (#685)
- **entities:** Sticky header with edit button, linked names in tables (#683)
- **properties:** The lock says why a property is not editable (#682)
- **entities:** Undo discarding, confirm saving, ask before leaving (#680)
- **entities:** Edit bar shows errors at once and leads to changed fields (#679)
- **entities:** Files on the collection page (#677)
- **entities:** Dataset page with properties, relations and files (#676)
- **entities:** Relations, datasets and files on the object page (#675)
- **entities:** Objects on the project page (#674)
- **entities:** Collection page with properties, objects and datasets (#673)
- **entities:** Shared header and identification on all entity pages (#672)
- **entities:** One edit mode per entity page (#659)
- **entities:** Shared frame for entity pages (#658)
- **entities:** Rework the entity model for openBIS 7 and 20.10 (#660)
- **mocks:** Property mock data across fields of physics (#648)
- **props:** Keep unsaved property changes in the browser (#646)
- **props:** Entity property form on the object page (#645)
- **props:** Entity property values, form state and edit rules (#626)
- **props:** Copy button for every property value in view mode (#623)
- **props:** JSON property field (#621)
- **props:** Add XML property field (#622)
- **props:** VARCHAR property field (#612)
- **props:** MULTILINE_VARCHAR property field (#617)
- **props:** MULTILINE_VARCHAR property field (#210)
- **props:** VARCHAR property field (#209)
- **props:** CONTROLLEDVOCABULARY property field (#614)
- **props:** BOOLEAN property field (chip) (#611)
- **props:** HYPERLINK property field (#613)
- **props:** OBJECT picker and read-only MATERIAL property fields (#616)
- **props:** DATE and TIMESTAMP property fields (#615)
- **props:** Display property values in the browser locale (#618)
- **props:** INTEGER and REAL property fields (#609)
- **props:** Property field foundation (contract, shell, mocks) (#608)
- **infra:** Storybook as required workbench and milestone progress reporting (#593)
- **mock:** New mock provider and data (#35)
- **entities:** Implement dynamic routing and fix CI issues (#34)

### Fixes

- **search:** Find only datasets with an object for "object ()" (#775)
- **shell:** Keep the page in place when the scrollbar appears (#754)
- **api:** No crash on openBIS 20.10 for users without an administrator role (#726)
- **theme:** Readable colours, correct relative times, and a theme page (#692)
- **properties:** Exact INTEGER values, ftp links, timestamps in the browser time zone (#670)
- Close gaps from the docs restructuring and small UI bugs (#647)
- **props:** Write an invalid stored value only after an edit (#627)
- **ci:** Run close-linked-issues on pull_request (#610)
- **shell:** Resolve breadcrumbs from data on entity routes (#605)
- **dashboard:** Collapse overflowing SpaceCard tags into a +N pill (#595)
