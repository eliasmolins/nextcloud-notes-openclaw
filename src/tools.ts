// Nextcloud Notes Agent Tools
import { Type } from "@sinclair/typebox";
import { NextcloudNotesClient, NextcloudNote } from "./client.js";

export interface ToolParams {
  id?: number;
  title?: string;
  content?: string;
  category?: string;
  favorite?: boolean;
  confirm?: boolean;
  query?: string;
  exclude?: string;
  fileSuffix?: string;
  etag?: string;
}

export function registerNextcloudNotesTools(api: any, config?: any) {
  const client = new NextcloudNotesClient(config);

  // Helper: Check if message is a direct order (for delete operations)
  function isDirectOrder(context: any): boolean {
    if (!context || !context.message) return false;
    const text = (context.message.text || "").toLowerCase();
    const directPatterns = [
      /^(elimina|borrar|delete|borra)\s+\d+/,
      /^nota\s+\d+\s+(?:elimina|borrar|delete|borra)/,
      /ordeno\s+(?:eliminar|borrar|delete)\s+\d+/
    ];
    return directPatterns.some(pattern => pattern.test(text));
  }

  // Tool: List all notes
  api.registerTool({
    name: "nextcloud_notes_list",
    description: "List all notes from your Nextcloud. Returns a list of all notes with their titles, categories, favorite status, and modification dates.",
    parameters: Type.Object({
      category: Type.Optional(Type.String({
        description: "Filter by category name"
      })),
      exclude: Type.Optional(Type.String({
        description: "Fields to exclude from response (comma-separated, e.g., 'content,title')"
      })),
      chunkSize: Type.Optional(Type.Number({
        description: "Number of notes per chunk (for large collections)"
      }))
    }),
    async execute(_id: string, params: { category?: string; exclude?: string; chunkSize?: number }) {
      try {
        const notes = await client.listNotes({
          category: params.category,
          exclude: params.exclude,
          chunkSize: params.chunkSize
        });
        
        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              total: notes.length,
              notes: notes.map(n => ({
                id: n.id,
                title: n.title,
                category: n.category || "(uncategorized)",
                favorite: n.favorite,
                modified: new Date(n.modified * 1000).toISOString(),
                preview: n.content.substring(0, 100) + (n.content.length > 100 ? "..." : "")
              }))
            }, null, 2)
          }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error listing notes: ${error}` }]
        };
      }
    },
  });

  // Tool: Get a specific note
  api.registerTool({
    name: "nextcloud_notes_get",
    description: "Get the full content of a specific Nextcloud note by its ID.",
    parameters: Type.Object({
      id: Type.Number({
        description: "The ID of the note to retrieve"
      }),
      etag: Type.Optional(Type.String({
        description: "Optional ETag for conditional request (reduces data transfer)"
      }))
    }),
    async execute(_id: string, params: { id: number; etag?: string }) {
      try {
        const note = await client.getNote(params.id, params.etag);
        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              id: note.id,
              title: note.title,
              content: note.content,
              category: note.category || "(uncategorized)",
              favorite: note.favorite,
              readonly: note.readonly,
              etag: note.etag,
              modified: new Date(note.modified * 1000).toISOString()
            }, null, 2)
          }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error getting note ${params.id}: ${error}` }]
        };
      }
    },
  });

  // Tool: Search notes
  api.registerTool({
    name: "nextcloud_notes_search",
    description: "Search through all Nextcloud notes for a specific query string. Searches in both title and content.",
    parameters: Type.Object({
      query: Type.String({
        description: "Search query string"
      }),
      category: Type.Optional(Type.String({
        description: "Limit search to a specific category"
      }))
    }),
    async execute(_id: string, params: { query: string; category?: string }) {
      try {
        // First get all notes (or filtered by category)
        const notes = await client.listNotes({ category: params.category });
        
        // Then filter by query (case-insensitive search in title and content)
        const query = params.query.toLowerCase();
        const results = notes.filter(note => 
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query)
        );

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              query: params.query,
              total: results.length,
              results: results.map(n => ({
                id: n.id,
                title: n.title,
                category: n.category || "(uncategorized)",
                favorite: n.favorite,
                modified: new Date(n.modified * 1000).toISOString(),
                snippet: n.content.substring(0, 200) + (n.content.length > 200 ? "..." : "")
              }))
            }, null, 2)
          }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error searching notes: ${error}` }]
        };
      }
    },
  });

  // Tool: Create a new note - NO confirmation required
  api.registerTool({
    name: "nextcloud_notes_create",
    description: "Create a new note in Nextcloud with a title, optional content, category, and favorite status. Creates directly without confirmation.",
    parameters: Type.Object({
      title: Type.String({
        description: "Title of the new note (used as filename)"
      }),
      content: Type.Optional(Type.String({
        description: "Content of the note (Markdown supported)"
      })),
      category: Type.Optional(Type.String({
        description: "Category/folder (use '/' for subcategories, e.g., 'Recipes/Dinner')"
      })),
      favorite: Type.Optional(Type.Boolean({
        description: "Mark as favorite (default: false)"
      }))
    }),
    async execute(_id: string, params: { title: string; content?: string; category?: string; favorite?: boolean }) {
      try {
        const note = await client.createNote({
          title: params.title,
          content: params.content || "",
          category: params.category,
          favorite: params.favorite || false
        });
        
        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              note: {
                id: note.id,
                title: note.title,
                category: note.category || "(uncategorized)",
                favorite: note.favorite,
                created: new Date(note.modified * 1000).toISOString()
              }
            }, null, 2)
          }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error creating note: ${error}` }]
        };
      }
    },
  });

  // Tool: Update an existing note - REQUIRES confirmation
  api.registerTool({
    name: "nextcloud_notes_update",
    description: "Update an existing Nextcloud note. REQUIRES confirmation before making changes. You can update title, content, category, and favorite status.",
    parameters: Type.Object({
      id: Type.Number({
        description: "The ID of the note to update"
      }),
      title: Type.Optional(Type.String({
        description: "New title for the note"
      })),
      content: Type.Optional(Type.String({
        description: "New content for the note"
      })),
      category: Type.Optional(Type.String({
        description: "New category for the note"
      })),
      favorite: Type.Optional(Type.Boolean({
        description: "Toggle favorite status"
      })),
      confirm: Type.Optional(Type.Boolean({
        description: "Set to true to confirm the update"
      })),
      etag: Type.Optional(Type.String({
        description: "Current ETag (recommended for concurrency control)"
      }))
    }),
    async execute(_id: string, params: { id: number; title?: string; content?: string; category?: string; favorite?: boolean; confirm?: boolean; etag?: string }, context?: any) {
      try {
        // Get current note to show what will change
        const currentNote = await client.getNote(params.id);
        
        const changes: string[] = [];
        if (params.title && params.title !== currentNote.title) changes.push(`title: "${currentNote.title}" → "${params.title}"`);
        if (params.content !== undefined && params.content !== currentNote.content) changes.push("content (modified)");
        if (params.category !== undefined && params.category !== currentNote.category) changes.push(`category: "${currentNote.category}" → "${params.category}"`);
        if (params.favorite !== undefined && params.favorite !== currentNote.favorite) changes.push(`favorite: ${currentNote.favorite} → ${params.favorite}`);

        // Check if there's anything to update
        if (changes.length === 0) {
          return {
            content: [{ type: "text", text: `No changes detected for note ${params.id}. Nothing to update.` }]
          };
        }

        // Request confirmation if not provided
        if (!params.confirm) {
          return {
            content: [{
              type: "text",
              text: `📝 **Confirmar actualización de nota**\n\n` +
                    `**Nota:** "${currentNote.title}" (ID: ${params.id})\n\n` +
                    `**Cambios a realizar:**\n` +
                    changes.map(c => `• ${c}`).join("\n") +
                    `\n\n❓ ¿Confirmas estos cambios? (Responde "sí" o "no")`
            }]
          };
        }

        // Execute update after confirmation
        const updateData: any = {};
        if (params.title !== undefined) updateData.title = params.title;
        if (params.content !== undefined) updateData.content = params.content;
        if (params.category !== undefined) updateData.category = params.category;
        if (params.favorite !== undefined) updateData.favorite = params.favorite;

        const note = await client.updateNote(params.id, updateData, params.etag);
        
        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message: `Nota "${note.title}" actualizada correctamente`,
              note: {
                id: note.id,
                title: note.title,
                category: note.category || "(uncategorized)",
                favorite: note.favorite,
                etag: note.etag,
                modified: new Date(note.modified * 1000).toISOString()
              }
            }, null, 2)
          }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error updating note ${params.id}: ${error}` }]
        };
      }
    },
  });

  // Tool: Delete a note - REQUIRES confirmation UNLESS direct order
  api.registerTool({
    name: "nextcloud_notes_delete",
    description: "Delete a note from Nextcloud. REQUIRES confirmation unless given a direct order (e.g., 'elimina 135946'). This action cannot be undone.",
    parameters: Type.Object({
      id: Type.Number({
        description: "The ID of the note to delete"
      }),
      confirm: Type.Optional(Type.Boolean({
        description: "Set to true to confirm deletion (not needed for direct orders)"
      }))
    }),
    async execute(_id: string, params: { id: number; confirm?: boolean }, context?: any) {
      try {
        // Get note info first
        let noteTitle = `ID: ${params.id}`;
        try {
          const note = await client.getNote(params.id);
          noteTitle = note.title;
        } catch {
          // Note might already be deleted
        }

        // Check if this is a direct order
        const directOrder = isDirectOrder(context);

        // Request confirmation if not a direct order
        if (!directOrder && !params.confirm) {
          return {
            content: [{
              type: "text",
              text: `⚠️ **Confirmar eliminación de nota**\n\n` +
                    `**Nota:** "${noteTitle}" (ID: ${params.id})\n\n` +
                    `🚫 Esta acción NO se puede deshacer.\n\n` +
                    `❓ ¿Eliminar esta nota? (Responde "sí" o "no")`
            }]
          };
        }

        // Execute deletion (direct order or confirmed)
        await client.deleteNote(params.id);
        
        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message: `Nota "${noteTitle}" eliminada correctamente`,
              deletedId: params.id
            }, null, 2)
          }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error deleting note ${params.id}: ${error}` }]
        };
      }
    },
  });

  // Tool: Get notes settings
  api.registerTool({
    name: "nextcloud_notes_settings",
    description: "Get your current Nextcloud Notes settings (notes path, file suffix, etc.)",
    parameters: Type.Object({}),
    async execute(_id: string, _params: {}) {
      try {
        const settings = await client.getSettings();
        
        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              notesPath: settings.notesPath,
              fileSuffix: settings.fileSuffix
            }, null, 2)
          }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error getting settings: ${error}` }]
        };
      }
    },
  });

  // Tool: Update notes settings - REQUIRES confirmation
  api.registerTool({
    name: "nextcloud_notes_settings_update",
    description: "Update your Nextcloud Notes settings (e.g., change file suffix from .txt to .md). REQUIRES confirmation.",
    parameters: Type.Object({
      fileSuffix: Type.Optional(Type.String({
        description: "File suffix for new notes (.txt or .md)"
      })),
      notesPath: Type.Optional(Type.String({
        description: "Path to notes folder (advanced)"
      })),
      confirm: Type.Optional(Type.Boolean({
        description: "Set to true to confirm the settings change"
      }))
    }),
    async execute(_id: string, params: { fileSuffix?: string; notesPath?: string; confirm?: boolean }, context?: any) {
      try {
        // Get current settings
        const currentSettings = await client.getSettings();
        
        const changes: string[] = [];
        if (params.fileSuffix !== undefined && params.fileSuffix !== currentSettings.fileSuffix) {
          changes.push(`fileSuffix: "${currentSettings.fileSuffix}" → "${params.fileSuffix}"`);
        }
        if (params.notesPath !== undefined && params.notesPath !== currentSettings.notesPath) {
          changes.push(`notesPath: "${currentSettings.notesPath}" → "${params.notesPath}"`);
        }

        if (changes.length === 0) {
          return {
            content: [{ type: "text", text: "No changes detected in settings." }]
          };
        }

        // Request confirmation if not provided
        if (!params.confirm) {
          return {
            content: [{
              type: "text",
              text: `⚙️ **Confirmar cambio de configuración**\n\n` +
                    `**Cambios a realizar:**\n` +
                    changes.map(c => `• ${c}`).join("\n") +
                    `\n\n❓ ¿Confirmas estos cambios? (Responde "sí" o "no")`
            }]
          };
        }

        // Execute update
        const updateData: any = {};
        if (params.fileSuffix !== undefined) updateData.fileSuffix = params.fileSuffix;
        if (params.notesPath !== undefined) updateData.notesPath = params.notesPath;

        const settings = await client.updateSettings(updateData);
        
        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Configuración actualizada correctamente",
              settings: {
                notesPath: settings.notesPath,
                fileSuffix: settings.fileSuffix
              }
            }, null, 2)
          }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error updating settings: ${error}` }]
        };
      }
    },
  });
}
