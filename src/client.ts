// Nextcloud Notes API Client
import { Type } from "@sinclair/typebox";

export interface NextcloudNote {
  id: number;
  title: string;
  content: string;
  category: string;
  favorite: boolean;
  modified: number;
  etag: string;
  readonly: boolean;
}

export interface NextcloudNotesSettings {
  notesPath: string;
  fileSuffix: string;
}

export interface NextcloudNotesConfig {
  server: string;
  username: string;
  password: string;
  notesPath?: string;
}

export class NextcloudNotesClient {
  private baseUrl: string;
  private authHeader: string;
  private notesPath: string;

  constructor(config?: NextcloudNotesConfig) {
    if (config) {
      // Use explicit config
      this.baseUrl = config.server.replace(/\/$/, "");
      this.notesPath = config.notesPath || "/index.php/apps/notes/api/v1";
      this.authHeader = "Basic " + Buffer.from(`${config.username}:${config.password}`).toString("base64");
    } else {
      // Try to load from CalDAV config
      const caldavConfig = this.loadCalDAVConfig();
      if (!caldavConfig) {
        throw new Error("No Nextcloud configuration found. Please configure CalDAV or provide explicit config.");
      }
      this.baseUrl = caldavConfig.server;
      this.notesPath = "/index.php/apps/notes/api/v1";
      this.authHeader = "Basic " + Buffer.from(`${caldavConfig.username}:${caldavConfig.password}`).toString("base64");
    }
  }

  private loadCalDAVConfig(): NextcloudNotesConfig | null {
    try {
      const fs = require("fs");
      const configPath = process.env.HOME + "/.config/vdirsyncer/config";
      
      if (!fs.existsSync(configPath)) {
        return null;
      }
      
      const content = fs.readFileSync(configPath, "utf-8");
      
      // Extract server URL and username from CalDAV config
      const urlMatch = content.match(/url\s*=\s*(?:"|')?([^"'\n]+)/);
      const userMatch = content.match(/username\s*=\s*(?:"|')?([^"'\n]+)/);
      const passMatch = content.match(/password\.fetch\s*=\s*\[.*,\s*"(.*?)"\]/);
      
      if (!urlMatch || !userMatch) {
        return null;
      }
      
      let server = urlMatch[1].trim();
      // Remove /remote.php/dav from URL to get base server
      server = server.replace(/\/remote\.php\/dav.*$/, "");
      
      let password = "";
      if (passMatch) {
        password = passMatch[1];
      } else {
        // Try to read password file
        const passPath = process.env.HOME + "/.config/vdirsyncer/password";
        if (fs.existsSync(passPath)) {
          password = fs.readFileSync(passPath, "utf-8").trim();
        }
      }
      
      return {
        server,
        username: userMatch[1].trim(),
        password
      };
    } catch (error) {
      return null;
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${this.notesPath}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        "Authorization": this.authHeader,
        "Content-Type": "application/json",
        "Accept": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Nextcloud API error (${response.status}): ${error}`);
    }

    return response.json();
  }

  async listNotes(params?: { 
    category?: string; 
    exclude?: string;
    chunkSize?: number;
  }): Promise<NextcloudNote[]> {
    const queryParams = new URLSearchParams();
    if (params?.category) queryParams.set("category", params.category);
    if (params?.exclude) queryParams.set("exclude", params.exclude);
    if (params?.chunkSize) queryParams.set("chunkSize", params.chunkSize.toString());
    
    const query = queryParams.toString();
    const endpoint = "/notes" + (query ? `?${query}` : "");
    
    return this.request<NextcloudNote[]>(endpoint);
  }

  async getNote(id: number, etag?: string): Promise<NextcloudNote> {
    const headers: Record<string, string> = {};
    if (etag) {
      headers["If-None-Match"] = etag;
    }
    
    return this.request<NextcloudNote>(`/notes/${id}`, { headers });
  }

  async createNote(data: {
    title: string;
    content?: string;
    category?: string;
    favorite?: boolean;
  }): Promise<NextcloudNote> {
    return this.request<NextcloudNote>("/notes", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateNote(id: number, data: Partial<NextcloudNote>, etag?: string): Promise<NextcloudNote> {
    const headers: Record<string, string> = {};
    if (etag) {
      headers["If-Match"] = etag;
    }
    
    return this.request<NextcloudNote>(`/notes/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
      headers,
    });
  }

  async deleteNote(id: number): Promise<void> {
    await fetch(`${this.baseUrl}${this.notesPath}/notes/${id}`, {
      method: "DELETE",
      headers: {
        "Authorization": this.authHeader,
      },
    });
  }

  async getSettings(): Promise<NextcloudNotesSettings> {
    return this.request<NextcloudNotesSettings>("/settings");
  }

  async updateSettings(settings: Partial<NextcloudNotesSettings>): Promise<NextcloudNotesSettings> {
    return this.request<NextcloudNotesSettings>("/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    });
  }
}
