/**
 * Rich texts as openBIS stores them: HTML written by the ELN (CKEditor 5), by
 * its predecessor, and by other tools.
 */
import type { RawPropertyValue } from "@/lib/properties/model";
import { elnObjectAddress } from "@/lib/richText/objectLink";

/**
 * Address of an image the ELN uploaded. The mock file is in `public/`, under
 * the path of the real file service.
 */
const IMAGE_ADDRESS =
  "/openbis/openbis/file-service/eln-lims/3b/a1/4b/5f0c1f7e-2f0b-4d55-9a51-6b1d9f2f7c10/5f0c1f7e-2f0b-4d55-9a51-6b1d9f2f7c10.png";

/** Address of QD_B1_001 in the ELN. */
const LINKED_OBJECT_ADDRESS = elnObjectAddress("20240115093015001-5001");

/** Headings, lists, a table, an image, and links, as in a lab notebook. */
export const richTextReport =
  "<h2>Result</h2>" +
  "<p>The <strong>oleate ligand shell</strong> melts near 10 °C (ΔH = 21.4 J g<sup>-1</sup>). CO<sub>2</sub> was not detected.</p>" +
  `<p>Same batch as <a href="${LINKED_OBJECT_ADDRESS.replaceAll("&", "&amp;")}">CdSe core-shell QD, first synthesis run</a>.</p>` +
  `<figure class="image"><img src="${IMAGE_ADDRESS}" alt="DSC curve with a dip near 10 °C"><figcaption>Second heating run</figcaption></figure>` +
  "<h3>Runs</h3>" +
  '<figure class="table"><table><thead><tr><th>Run</th><th>Rate (K/min)</th><th>Onset (°C)</th></tr></thead><tbody><tr><td>1</td><td>10</td><td>8.7</td></tr><tr><td>2</td><td>20</td><td>9.4</td></tr></tbody></table></figure>' +
  "<h3>Next steps</h3>" +
  '<ol><li>Repeat with a smaller mass<ul><li>below 3 mg</li><li>sealed crucible</li></ul></li><li>Compare with the <a href="https://example.org/dsc">reference curve</a></li></ol>';

/** All other formats of the ELN editor. */
export const richTextElnFormats =
  '<p><u>Underlined</u>, <s>deleted</s>, <mark class="marker-yellow">marked</mark>, <mark class="pen-red">red pen</mark>, <span class="text-big">big</span>, <span class="text-small">small</span>, <span style="color:hsl(210,75%,40%);font-family:\'Courier New\', Courier, monospace;">blue and monospace</span></p>' +
  '<p style="text-align:center;">Centred</p>' +
  "<blockquote><p>Do not heat above 300 °C.</p></blockquote>" +
  '<figure class="media"><oembed url="https://example.org/videos/hot-injection"></oembed></figure>';

/** Formatting that no editor of openBIS offers, written by a script. */
export const richTextImported =
  '<p>Evaluated with:</p><pre>onset = tangent(curve, "left")</pre><p>Result as in run 1.</p>';

/** Many paragraphs, for the toolbar that stays in view. */
export const richTextLong = Array.from(
  { length: 24 },
  (_, index) =>
    `<p>Day ${index + 1}: The dispersion stayed clear. Absorption at 578 nm changed by less than 1 %, so the sample was stored at 4 °C under nitrogen again.</p>`,
).join("");

/** Typed in a tool without formatting. */
export const richTextPlain: RawPropertyValue =
  "Melting near 10 °C (T<300 K).\nNo glass transition.\n\nRepeat with 3 mg.";
