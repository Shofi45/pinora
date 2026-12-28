import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ImageUploadButton } from "@/components/ImageUploadButton";
import { Icon } from "@/components/Icon";
import { deleteContentImage, getMediaUrl } from "@/lib/media";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const isSafeLink = (value: string) =>
  /^(https?:\/\/|mailto:|\/|#)/i.test(value);

function inlineMarkdownToHtml(value: string) {
  const pattern =
    /(!\[([^\]]*)\]\(([^)\r\n]+)\)|\[([^\]]+)\]\(([^)\r\n]+)\)|\*\*\*([^*]+)\*\*\*|\*\*([^*]+)\*\*|~~([^~]+)~~|\*([^*]+)\*)/g;
  let html = "";
  let lastIndex = 0;

  for (const match of value.matchAll(pattern)) {
    const index = match.index ?? 0;
    html += escapeHtml(value.slice(lastIndex, index));
    if (match[1] && match[2] !== undefined && match[3]) {
      const source = match[3].trim();
      if (
        /^(https?:\/\/|blob:|data:image\/|\/|images\/|materi\/)/i.test(source)
      ) {
        html += `<img src="${escapeHtml(getMediaUrl(source))}" data-markdown-src="${escapeHtml(source)}" alt="${escapeHtml(match[2])}">`;
      } else {
        html += escapeHtml(match[0]);
      }
    } else if (match[4] && match[5]) {
      const href = match[5].trim();
      html += isSafeLink(href)
        ? `<a href="${escapeHtml(href)}" data-markdown-href="${escapeHtml(href)}">${escapeHtml(match[4])}</a>`
        : escapeHtml(match[0]);
    } else if (match[6]) {
      html += `<strong><em>${escapeHtml(match[6])}</em></strong>`;
    } else if (match[7]) {
      html += `<strong>${escapeHtml(match[7])}</strong>`;
    } else if (match[8]) {
      html += `<del>${escapeHtml(match[8])}</del>`;
    } else if (match[9]) {
      html += `<em>${escapeHtml(match[9])}</em>`;
    }
    lastIndex = index + match[0].length;
  }

  return html + escapeHtml(value.slice(lastIndex));
}

function markdownToHtml(markdown: string): string {
  const blocks = markdown
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return blocks
    .map((block) => {
      const aligned = block.match(
        /^:::align-(left|center|right|justify)\n([\s\S]*?)\n:::$/,
      );
      if (aligned) {
        return `<div style="text-align: ${aligned[1]}">${markdownToHtml(aligned[2])}</div>`;
      }

      const lines = block.split("\n");
      if (lines.every((line) => line.trim().startsWith("|"))) {
        const rows = lines.map((line) =>
          line
            .trim()
            .replace(/^\||\|$/g, "")
            .split("|")
            .map((cell) => cell.trim()),
        );
        if (rows.length > 1 && /^\s*:?-+:?\s*$/.test(rows[1][0] ?? "")) {
          rows.splice(1, 1);
        }
        const header = rows[0] ?? [];
        return `<table><thead><tr>${header
          .map((cell) => `<th>${inlineMarkdownToHtml(cell)}</th>`)
          .join("")}</tr></thead><tbody>${rows
          .slice(1)
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${inlineMarkdownToHtml(cell)}</td>`).join("")}</tr>`,
          )
          .join("")}</tbody></table>`;
      }

      if (block.startsWith("## ")) {
        return `<h2>${inlineMarkdownToHtml(block.slice(3))}</h2>`;
      }
      if (block.startsWith("### ")) {
        return `<h3>${inlineMarkdownToHtml(block.slice(4))}</h3>`;
      }
      if (lines.every((line) => line.startsWith("- "))) {
        return `<ul>${lines
          .map((line) => `<li>${inlineMarkdownToHtml(line.slice(2))}</li>`)
          .join("")}</ul>`;
      }
      if (lines.every((line) => /^\d+[.)]\s/.test(line))) {
        return `<ol>${lines
          .map(
            (line) =>
              `<li>${inlineMarkdownToHtml(line.replace(/^\d+[.)]\s/, ""))}</li>`,
          )
          .join("")}</ol>`;
      }

      return `<p>${lines.map(inlineMarkdownToHtml).join("<br>")}</p>`;
    })
    .join("");
}

function serializeInline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (!(node instanceof HTMLElement)) return "";

  const children = () =>
    Array.from(node.childNodes, (child) => serializeInline(child)).join("");
  switch (node.tagName) {
    case "SCRIPT":
    case "STYLE":
      return "";
    case "BR":
      return "\n";
    case "STRONG":
    case "B":
      return `**${children()}**`;
    case "EM":
    case "I":
      return `*${children()}*`;
    case "DEL":
    case "S":
    case "STRIKE":
      return `~~${children()}~~`;
    case "A": {
      const label = children();
      const href = node.dataset.markdownHref || node.getAttribute("href") || "";
      return isSafeLink(href) ? `[${label}](${href})` : label;
    }
    case "IMG": {
      const source = node.dataset.markdownSrc || node.getAttribute("src") || "";
      const alt = node.getAttribute("alt") || "";
      return `![${alt}](${source})`;
    }
    case "TABLE": {
      const rows = Array.from(node.querySelectorAll("tr")).map((row) =>
        Array.from(row.cells).map((cell) =>
          serializeInline(cell)
            .replace(/\s*\n\s*/g, " ")
            .replace(/\|/g, "\\|")
            .trim(),
        ),
      );
      if (rows.length === 0) return "";
      const formatRow = (row: string[]) => `| ${row.join(" | ")} |`;
      return [
        formatRow(rows[0]),
        formatRow(rows[0].map(() => "---")),
        ...rows.slice(1).map(formatRow),
      ].join("\n");
    }
    case "UL":
    case "OL": {
      const items = Array.from(node.children).filter(
        (child) => child.tagName === "LI",
      );
      return items
        .map((item, index) => {
          const text = serializeInline(item)
            .replace(/\s*\n\s*/g, " ")
            .trim();
          return node.tagName === "OL" ? `${index + 1}. ${text}` : `- ${text}`;
        })
        .join("\n");
    }
    case "LI":
    case "TH":
    case "TD":
      return children();
    default:
      return children();
  }
}

function serializeBlock(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? "").trim();
  }
  if (!(node instanceof HTMLElement)) return "";
  if (node.tagName === "SCRIPT" || node.tagName === "STYLE") return "";
  if (
    node.tagName === "TABLE" ||
    node.tagName === "UL" ||
    node.tagName === "OL"
  ) {
    return serializeInline(node);
  }
  if (node.tagName === "IMG") return serializeInline(node);

  const content = Array.from(node.childNodes, (child) => serializeBlock(child))
    .filter(Boolean)
    .join("\n\n");
  if (!content) return "";

  let formatted = content;
  if (node.tagName === "H1" || node.tagName === "H2") {
    formatted = `## ${serializeInlineChildren(node)}`;
  } else if (
    node.tagName === "H3" ||
    node.tagName === "H4" ||
    node.tagName === "H5"
  ) {
    formatted = `### ${serializeInlineChildren(node)}`;
  } else if (node.tagName === "P") {
    formatted = serializeInlineChildren(node).trim();
  }

  const alignment = node.style.textAlign;
  if (
    alignment === "center" ||
    alignment === "right" ||
    alignment === "justify"
  ) {
    return `:::align-${alignment}\n${formatted}\n:::`;
  }
  return formatted;
}

function serializeInlineChildren(node: Node) {
  return Array.from(node.childNodes, (child) => serializeInline(child)).join(
    "",
  );
}

function htmlToMarkdown(editor: HTMLElement) {
  return Array.from(editor.childNodes, (node) => serializeBlock(node))
    .filter(Boolean)
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function MarkdownEditor({
  value,
  onChange,
  rows = 12,
  maxLength = 100000,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const lastValueRef = useRef<string | null>(null);
  const [hasTableSelection, setHasTableSelection] = useState(false);
  const imagePattern = /!\[([^\]]*)\]\(([^)\r\n]+)\)/g;
  const images = Array.from(value.matchAll(imagePattern)).map(
    (match, index) => ({
      id: `${index}-${match[2]}`,
      alt: match[1] || "",
      src: match[2],
    }),
  );

  const updateTableSelection = () => {
    const editor = editorRef.current;
    const node = window.getSelection()?.anchorNode;
    const element = node instanceof Element ? node : node?.parentElement;
    setHasTableSelection(
      Boolean(
        editor &&
        element &&
        editor.contains(element) &&
        element.closest("td, th"),
      ),
    );
  };

  useEffect(() => {
    document.addEventListener("selectionchange", updateTableSelection);
    return () =>
      document.removeEventListener("selectionchange", updateTableSelection);
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || lastValueRef.current === value) return;
    editor.innerHTML = markdownToHtml(value);
    lastValueRef.current = value;
  }, [value]);

  const syncEditorValue = () => {
    const editor = editorRef.current;
    if (!editor) return;
    const next = htmlToMarkdown(editor);
    if (next.length > maxLength) {
      editor.innerHTML = markdownToHtml(lastValueRef.current ?? value);
      return;
    }
    if (next === lastValueRef.current) return;
    lastValueRef.current = next;
    onChange(next);
  };

  const runCommand = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    syncEditorValue();
  };

  const insertLink = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !selection.toString()) {
      document.execCommand("insertText", false, "teks tautan");
      const currentSelection = window.getSelection();
      if (currentSelection?.rangeCount) {
        const range = currentSelection.getRangeAt(0);
        range.setStart(
          range.startContainer,
          Math.max(0, range.startOffset - "teks tautan".length),
        );
        currentSelection.removeAllRanges();
        currentSelection.addRange(range);
      }
    }
    document.execCommand("createLink", false, "https://alamat-tautan");
    const links = editor.querySelectorAll("a");
    const link = links[links.length - 1];
    if (link) link.dataset.markdownHref = "https://alamat-tautan";
    syncEditorValue();
  };

  const insertTable = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    document.execCommand(
      "insertHTML",
      false,
      `<table><thead><tr><th>Kolom 1</th><th>Kolom 2</th><th>Kolom 3</th></tr></thead><tbody><tr><td>Isi 1</td><td>Isi 2</td><td>Isi 3</td></tr><tr><td>Isi 1</td><td>Isi 2</td><td>Isi 3</td></tr></tbody></table><p><br></p>`,
    );
    const tables = editor.querySelectorAll("table");
    const firstCell = tables[tables.length - 1]?.querySelector("th");
    if (firstCell) {
      const range = document.createRange();
      range.selectNodeContents(firstCell);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    syncEditorValue();
  };

  const selectedTableCell = () => {
    const editor = editorRef.current;
    const range =
      savedRangeRef.current ??
      (window.getSelection()?.rangeCount
        ? window.getSelection()?.getRangeAt(0)
        : undefined);
    const node = range?.commonAncestorContainer;
    const element = node instanceof Element ? node : node?.parentElement;
    const cell = element?.closest("td, th");
    return editor && cell && editor.contains(cell)
      ? (cell as HTMLTableCellElement)
      : null;
  };

  const focusCell = (cell: HTMLTableCellElement) => {
    const range = document.createRange();
    range.selectNodeContents(cell);
    range.collapse(false);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    savedRangeRef.current = null;
    setHasTableSelection(true);
  };

  const addTableRow = () => {
    const cell = selectedTableCell();
    const row = cell?.closest("tr");
    const table = row?.closest("table");
    if (!cell || !row || !table) return;

    let newRow: HTMLTableRowElement;
    if (row.parentElement?.tagName === "THEAD") {
      const body = table.tBodies[0] ?? table.createTBody();
      newRow = body.insertRow(0);
    } else {
      newRow = document.createElement("tr");
      row.parentElement?.insertBefore(newRow, row.nextSibling);
    }

    const columnCount = table.rows[0]?.cells.length ?? row.cells.length;
    for (let index = 0; index < columnCount; index += 1) {
      newRow.insertCell();
    }
    focusCell(newRow.cells[0]);
    syncEditorValue();
  };

  const addTableColumn = () => {
    const cell = selectedTableCell();
    const row = cell?.closest("tr");
    const table = row?.closest("table");
    if (!cell || !row || !table) return;

    const columnIndex = cell.cellIndex + 1;
    let focusedCell: HTMLTableCellElement | null = null;
    for (const tableRow of Array.from(table.rows)) {
      const isHeader = tableRow.parentElement?.tagName === "THEAD";
      const newCell = document.createElement(isHeader ? "th" : "td");
      tableRow.insertBefore(newCell, tableRow.cells[columnIndex] ?? null);
      if (tableRow === row) focusedCell = newCell;
    }

    if (focusedCell) {
      focusCell(focusedCell);
      syncEditorValue();
    }
  };

  const addImage = (url: string, file: File) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
    const alt = file.name.replace(/\.[^.]+$/, "").replace(/[[\]]/g, " ");
    document.execCommand(
      "insertHTML",
      false,
      `<p><img src="${escapeHtml(getMediaUrl(url))}" data-markdown-src="${escapeHtml(url)}" alt="${escapeHtml(alt)}"></p><p><br></p>`,
    );
    savedRangeRef.current = null;
    syncEditorValue();
  };

  const replaceImage = async (
    index: number,
    oldSource: string,
    url: string,
  ) => {
    const image = editorRef.current?.querySelectorAll("img")[index];
    if (!image) return;
    image.setAttribute("src", getMediaUrl(url));
    image.setAttribute("data-markdown-src", url);
    syncEditorValue();

    // Perubahan materi tetap berhasil walau file lama gagal dibersihkan.
    try {
      await deleteContentImage(oldSource);
    } catch (reason) {
      console.error("Gambar lama tidak berhasil dihapus dari Storage.", reason);
    }
  };

  const removeImage = async (index: number, source: string) => {
    const image = editorRef.current?.querySelectorAll("img")[index];
    if (!image) return;
    const wrapper = image.parentElement;
    image.remove();
    if (
      wrapper?.tagName === "P" &&
      !wrapper.textContent?.trim() &&
      !wrapper.querySelector("img")
    ) {
      wrapper.remove();
    }
    syncEditorValue();

    try {
      await deleteContentImage(source);
    } catch (reason) {
      console.error("Gambar tidak berhasil dihapus dari Storage.", reason);
    }
  };

  const preserveSelection = (event: MouseEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element) || !event.target.closest("button")) {
      return;
    }
    const editor = editorRef.current;
    const selection = window.getSelection();
    savedRangeRef.current = null;
    if (editor && selection?.rangeCount) {
      const range = selection.getRangeAt(0);
      if (editor.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
      }
    }
    event.preventDefault();
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    document.execCommand(
      "insertText",
      false,
      event.clipboardData.getData("text/plain"),
    );
  };

  return (
    <div className="markdown-editor">
      <div className="markdown-toolbar" aria-label="Pemformatan teks">
        <div
          className="markdown-toolbar-group"
          role="group"
          aria-label="Format karakter"
        >
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("bold")}
            aria-label="Tebalkan"
            title="Tebalkan"
          >
            <Icon name="bold" size={18} />
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("italic")}
            aria-label="Miring"
            title="Miring"
          >
            <Icon name="italic" size={18} />
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("strikeThrough")}
            aria-label="Coret"
            title="Coret"
          >
            <Icon name="strikethrough" size={18} />
          </button>
        </div>
        <span className="markdown-toolbar-divider" />
        <div
          className="markdown-toolbar-group"
          role="group"
          aria-label="Gaya paragraf"
        >
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("formatBlock", "h2")}
            aria-label="Judul bagian"
            title="Judul bagian"
          >
            <Icon name="heading-2" size={19} />
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("formatBlock", "h3")}
            aria-label="Subjudul"
            title="Subjudul"
          >
            <Icon name="heading-3" size={19} />
          </button>
        </div>
        <span className="markdown-toolbar-divider" />
        <div
          className="markdown-toolbar-group"
          role="group"
          aria-label="Daftar"
        >
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("insertUnorderedList")}
            aria-label="Daftar berpoin"
            title="Daftar berpoin"
          >
            <Icon name="list-bulleted" size={18} />
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("insertOrderedList")}
            aria-label="Daftar bernomor"
            title="Daftar bernomor"
          >
            <Icon name="list-numbered" size={19} />
          </button>
        </div>
        <span className="markdown-toolbar-divider" />
        <div
          className="markdown-toolbar-group"
          role="group"
          aria-label="Perataan paragraf"
        >
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("justifyLeft")}
            aria-label="Rata kiri"
            title="Rata kiri"
          >
            <Icon name="align-left" size={18} />
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("justifyCenter")}
            aria-label="Rata tengah"
            title="Rata tengah"
          >
            <Icon name="align-center" size={18} />
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("justifyRight")}
            aria-label="Rata kanan"
            title="Rata kanan"
          >
            <Icon name="align-right" size={18} />
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("justifyFull")}
            aria-label="Rata kiri kanan"
            title="Rata kiri kanan"
          >
            <Icon name="align-justify" size={18} />
          </button>
        </div>
        <span className="markdown-toolbar-divider" />
        <div
          className="markdown-toolbar-group"
          role="group"
          aria-label="Tabel"
          onMouseDown={preserveSelection}
        >
          <button
            type="button"
            onClick={insertTable}
            aria-label="Sisipkan tabel"
            title="Sisipkan tabel"
          >
            <Icon name="table" size={18} />
          </button>
          <button
            type="button"
            className="markdown-toolbar-text-action"
            disabled={!hasTableSelection}
            onClick={addTableRow}
            aria-label="Tambah baris tabel"
            title="Tambahkan baris setelah baris yang dipilih"
          >
            + Baris
          </button>
          <button
            type="button"
            className="markdown-toolbar-text-action"
            disabled={!hasTableSelection}
            onClick={addTableColumn}
            aria-label="Tambah kolom tabel"
            title="Tambahkan kolom setelah kolom yang dipilih"
          >
            + Kolom
          </button>
        </div>
        <span className="markdown-toolbar-divider" />
        <div
          className="markdown-toolbar-group"
          role="group"
          aria-label="Sisipkan konten"
          onMouseDown={preserveSelection}
        >
          <button
            type="button"
            onClick={insertLink}
            aria-label="Sisipkan tautan"
            title="Sisipkan tautan"
          >
            <Icon name="link" size={18} />
          </button>
          <ImageUploadButton
            onUploaded={addImage}
            label="Sisipkan gambar"
            iconOnly
          />
        </div>
      </div>
      <div
        ref={editorRef}
        className="markdown-wysiwyg"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Isi materi"
        data-placeholder={placeholder ?? "Tulis isi materi di sini..."}
        style={{ minHeight: `${rows * 1.65 * 14 + 24}px` }}
        onInput={syncEditorValue}
        onKeyUp={updateTableSelection}
        onMouseUp={updateTableSelection}
        onPaste={handlePaste}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a"))
            event.preventDefault();
        }}
      />
      <small>
        Klik sel tabel, lalu pilih + Baris atau + Kolom untuk menambah bagian
        tabel.
      </small>
      {images.length > 0 && (
        <section
          className="markdown-image-previews"
          aria-label="Pratinjau gambar"
        >
          <div className="markdown-image-previews-heading">
            <b>Pratinjau gambar</b>
            <span>{images.length}</span>
          </div>
          <div className="markdown-image-previews-grid">
            {images.map((image, index) => (
              <figure key={image.id}>
                <img
                  src={getMediaUrl(image.src)}
                  alt={image.alt || "Gambar materi"}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>{image.alt || "Gambar materi"}</figcaption>
                <div className="markdown-image-preview-actions">
                  <ImageUploadButton
                    onUploaded={(url) => replaceImage(index, image.src, url)}
                    label="Ganti"
                  />
                  <button
                    type="button"
                    className="markdown-image-delete"
                    onClick={() => {
                      if (window.confirm("Hapus gambar ini dari materi?")) {
                        void removeImage(index, image.src);
                      }
                    }}
                  >
                    Hapus
                  </button>
                </div>
              </figure>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
