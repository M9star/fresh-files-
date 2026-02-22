import {
  App,
  Plugin,
  PluginSettingTab,
  Setting,
  TAbstractFile,
  TFile,
  TFolder,
  debounce,
} from "obsidian";

// ─── Settings ────────────────────────────────────────────────────────────────

interface FreshFilesSettings {
  // How many hours back counts as "fresh"
  freshnessWindowHours: number;
  // Color for fresh files
  freshFileColor: string;
  // Color for fresh folders (bubble-up)
  freshFolderColor: string;
  // Show left-border stripe instead of (or in addition to) text color
  showStripe: boolean;
  // Show a dot badge on fresh items
  showDot: boolean;
  // Stripe color
  stripeColor: string;
}

const DEFAULT_SETTINGS: FreshFilesSettings = {
  freshnessWindowHours: 24,
  freshFileColor: "#f0a500",
  freshFolderColor: "#e05c00",
  showStripe: true,
  showDot: true,
  stripeColor: "#f0a500",
};

// ─── Constants ───────────────────────────────────────────────────────────────

const PLUGIN_CLASS_FILE = "fresh-files--fresh-file";
const PLUGIN_CLASS_FOLDER = "fresh-files--fresh-folder";
const PLUGIN_CLASS_STRIPE = "fresh-files--stripe";
const PLUGIN_CLASS_DOT = "fresh-files--dot";

// ─── Plugin ──────────────────────────────────────────────────────────────────

export default class FreshFilesPlugin extends Plugin {
  settings: FreshFilesSettings;

  // Set of vault paths that are currently "fresh"
  private freshFiles: Set<string> = new Set();
  // Set of folder paths that contain at least one fresh file
  private freshFolders: Set<string> = new Set();

  async onload() {
    await this.loadSettings();

    // Add settings tab
    this.addSettingTab(new FreshFilesSettingTab(this.app, this));

    // Debounced refresh so rapid saves don't spam DOM updates
    const debouncedRefresh = debounce(
      () => this.refreshFreshness(),
      500,
      true
    );

    // Watch for file modifications
    this.registerEvent(
      this.app.vault.on("modify", () => debouncedRefresh())
    );
    this.registerEvent(
      this.app.vault.on("create", () => debouncedRefresh())
    );
    this.registerEvent(
      this.app.vault.on("delete", () => debouncedRefresh())
    );
    this.registerEvent(
      this.app.vault.on("rename", () => debouncedRefresh())
    );

    // Also refresh whenever the file explorer re-renders
    this.registerEvent(
      this.app.workspace.on("layout-change", () => debouncedRefresh())
    );

    // Run once on startup
    this.app.workspace.onLayoutReady(() => {
      this.refreshFreshness();
      // Re-run every 5 minutes in case the window rolls forward
      this.registerInterval(
        window.setInterval(() => this.refreshFreshness(), 5 * 60 * 1000)
      );
    });

    // Add a ribbon icon to manually trigger a refresh
    this.addRibbonIcon("flame", "Refresh Fresh Files", () => {
      this.refreshFreshness();
    });

    // Command palette entry
    this.addCommand({
      id: "refresh-fresh-files",
      name: "Refresh fresh file highlights",
      callback: () => this.refreshFreshness(),
    });
  }

  onunload() {
    this.clearAllHighlights();
  }

  // ── Core Logic ─────────────────────────────────────────────────────────────

  private refreshFreshness() {
    const cutoff = Date.now() - this.settings.freshnessWindowHours * 3600 * 1000;

    this.freshFiles.clear();
    this.freshFolders.clear();

    // Scan every file in the vault
    this.app.vault.getFiles().forEach((file: TFile) => {
      if (file.stat.mtime >= cutoff) {
        this.freshFiles.add(file.path);
        // Bubble up: mark every ancestor folder as fresh
        this.bubbleUpFolders(file.path);
      }
    });

    this.applyHighlights();
  }

  /**
   * Given a file path, walk up and mark every parent folder as fresh.
   * e.g.  "Projects/Work/meeting.md"  →  marks "Projects/Work" and "Projects"
   */
  private bubbleUpFolders(filePath: string) {
    const parts = filePath.split("/");
    // Remove the filename itself, keep only folder segments
    parts.pop();
    while (parts.length > 0) {
      this.freshFolders.add(parts.join("/"));
      parts.pop();
    }
  }

  // ── DOM Updates ────────────────────────────────────────────────────────────

  private applyHighlights() {
    // Grab the file explorer leaf
    const fileExplorer = this.app.workspace.getLeavesOfType("file-explorer")[0];
    if (!fileExplorer) return;

    const container = fileExplorer.view.containerEl;

    // ── Files ──
    container
      .querySelectorAll<HTMLElement>(".nav-file-title")
      .forEach((el) => {
        const path = el.getAttribute("data-path");
        if (!path) return;

        if (this.freshFiles.has(path)) {
          el.classList.add(PLUGIN_CLASS_FILE);
          if (this.settings.showStripe) el.classList.add(PLUGIN_CLASS_STRIPE);
          if (this.settings.showDot) this.ensureDot(el);
        } else {
          el.classList.remove(PLUGIN_CLASS_FILE, PLUGIN_CLASS_STRIPE);
          this.removeDot(el);
        }
      });

    // ── Folders ──
    container
      .querySelectorAll<HTMLElement>(".nav-folder-title")
      .forEach((el) => {
        const path = el.getAttribute("data-path");
        if (!path) return;

        if (this.freshFolders.has(path)) {
          el.classList.add(PLUGIN_CLASS_FOLDER);
          if (this.settings.showStripe) el.classList.add(PLUGIN_CLASS_STRIPE);
          if (this.settings.showDot) this.ensureDot(el);
        } else {
          el.classList.remove(PLUGIN_CLASS_FOLDER, PLUGIN_CLASS_STRIPE);
          this.removeDot(el);
        }
      });

    // Push CSS variables so styles.css can reference them
    this.updateCssVariables();
  }

  private clearAllHighlights() {
    document.querySelectorAll<HTMLElement>(
      `.${PLUGIN_CLASS_FILE}, .${PLUGIN_CLASS_FOLDER}, .${PLUGIN_CLASS_STRIPE}`
    ).forEach((el) => {
      el.classList.remove(
        PLUGIN_CLASS_FILE,
        PLUGIN_CLASS_FOLDER,
        PLUGIN_CLASS_STRIPE
      );
      this.removeDot(el);
    });
  }

  private ensureDot(el: HTMLElement) {
    if (el.querySelector(`.${PLUGIN_CLASS_DOT}`)) return;
    const dot = document.createElement("span");
    dot.className = PLUGIN_CLASS_DOT;
    el.prepend(dot);
  }

  private removeDot(el: HTMLElement) {
    el.querySelector(`.${PLUGIN_CLASS_DOT}`)?.remove();
  }

  private updateCssVariables() {
    document.body.style.setProperty(
      "--fresh-file-color",
      this.settings.freshFileColor
    );
    document.body.style.setProperty(
      "--fresh-folder-color",
      this.settings.freshFolderColor
    );
    document.body.style.setProperty(
      "--fresh-stripe-color",
      this.settings.stripeColor
    );
  }

  // ── Settings helpers ───────────────────────────────────────────────────────

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.updateCssVariables();
    this.refreshFreshness();
  }
}

// ─── Settings Tab ─────────────────────────────────────────────────────────────

class FreshFilesSettingTab extends PluginSettingTab {
  plugin: FreshFilesPlugin;

  constructor(app: App, plugin: FreshFilesPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Fresh Files Settings" });
    containerEl.createEl("p", {
      text: "Files modified within the window are highlighted, and that highlight bubbles up to every parent folder automatically.",
      cls: "setting-item-description",
    });

    // ── Freshness window ──
    new Setting(containerEl)
      .setName("Freshness window (hours)")
      .setDesc("Files modified within this many hours are considered fresh.")
      .addText((text) =>
        text
          .setPlaceholder("24")
          .setValue(String(this.plugin.settings.freshnessWindowHours))
          .onChange(async (value) => {
            const num = parseFloat(value);
            if (!isNaN(num) && num > 0) {
              this.plugin.settings.freshnessWindowHours = num;
              await this.plugin.saveSettings();
            }
          })
      );

    // ── File color ──
    new Setting(containerEl)
      .setName("Fresh file color")
      .setDesc("Text/icon color applied to freshly modified files.")
      .addColorPicker((cp) =>
        cp
          .setValue(this.plugin.settings.freshFileColor)
          .onChange(async (value) => {
            this.plugin.settings.freshFileColor = value;
            await this.plugin.saveSettings();
          })
      );

    // ── Folder color ──
    new Setting(containerEl)
      .setName("Fresh folder color")
      .setDesc("Text/icon color applied to folders containing fresh files.")
      .addColorPicker((cp) =>
        cp
          .setValue(this.plugin.settings.freshFolderColor)
          .onChange(async (value) => {
            this.plugin.settings.freshFolderColor = value;
            await this.plugin.saveSettings();
          })
      );

    // ── Stripe ──
    new Setting(containerEl)
      .setName("Show left-border stripe")
      .setDesc("Draws a colored vertical stripe on the left of fresh items.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.showStripe)
          .onChange(async (value) => {
            this.plugin.settings.showStripe = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Stripe color")
      .setDesc("Color of the left-border stripe.")
      .addColorPicker((cp) =>
        cp
          .setValue(this.plugin.settings.stripeColor)
          .onChange(async (value) => {
            this.plugin.settings.stripeColor = value;
            await this.plugin.saveSettings();
          })
      );

    // ── Dot badge ──
    new Setting(containerEl)
      .setName("Show dot badge")
      .setDesc("Adds a small colored dot before fresh file/folder names.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.showDot)
          .onChange(async (value) => {
            this.plugin.settings.showDot = value;
            await this.plugin.saveSettings();
          })
      );
  }
}
