---
name: nextcloud-notes
description: Manage Nextcloud Notes - create, read, update, delete, and search notes on your Nextcloud server. Uses the same authentication as your CalDAV calendar.
metadata: {"clawdbot":{"emoji":"📝","os":["linux"],"requires":{"bins":["curl","jq"],"install":[]}}
---

# Nextcloud Notes

Manage your Nextcloud Notes directly from OpenClaw. Create, read, update, delete, and search notes using the official Nextcloud Notes API.

## 🔐 Confirmation Rules

| Operation | Confirmation Required? |
|-----------|------------------------|
| **List notes** | ❌ No |
| **Get note** | ❌ No |
| **Search notes** | ❌ No |
| **Create note** | ❌ No (direct execution) |
| **Update note** | ✅ Yes - shows changes and asks for confirmation |
| **Delete note** | ✅ Yes - asks for confirmation |
| **Delete (direct order)** | ❌ No - e.g., "elimina 135946" executes directly |
| **Settings update** | ✅ Yes - shows changes and asks for confirmation |

### Direct Order Examples for Delete
These commands execute **without** confirmation:
- `elimina 135946`
- `borra la nota 135946`
- `delete 135946`
- `nota 135946 eliminar`

All other delete requests require explicit confirmation ("sí" or "no").

## Authentication

This skill uses the **same authentication as your CalDAV calendar** configuration. The credentials are read from:
- `~/.config/vdirsyncer/config` for server URL and username
- `~/.config/vdirsyncer/password` for the password/app token

If your CalDAV calendar is configured, this skill will work automatically.

## Configuration (if not using CalDAV)

If you don't have CalDAV configured, create `~/.config/nextcloud-notes/config`:

```json
{
  "server": "https://cloud.example.com",
  "username": "your-username",
  "password": "your-password-or-app-token",
  "notesPath": "/index.php/apps/notes/api/v1"
}
```

## API Endpoints Used

| Operation | Endpoint | Method |
|-----------|----------|--------|
| List notes | /notes | GET |
| Get note | /notes/{id} | GET |
| Create note | /notes | POST |
| Update note | /notes/{id} | PUT |
| Delete note | /notes/{id} | DELETE |
| Get settings | /settings | GET |
| Update settings | /settings | PUT |

## Note Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| `id` | integer (read-only) | Unique identifier |
| `title` | string | Note title (filename) |
| `content` | string | Note content (Markdown supported) |
| `category` | string | Category/folder (use "/" for subcategories) |
| `favorite` | boolean | Favorite flag |
| `modified` | integer | Unix timestamp |
| `etag` | string (read-only) | Entity tag for concurrency control |
| `readonly` | boolean (read-only) | Read-only flag |

## Usage Examples

### List all notes
```bash
nextcloud_notes_list
```

### Get a specific note
```bash
nextcloud_notes_get --id 123
```

### Search notes
```bash
nextcloud_notes_search --query "recipe"
```

### Create a new note (direct execution)
```bash
nextcloud_notes_create --title "Shopping List" --content "- Milk\n- Eggs\n- Bread" --category "Personal"
```

### Update a note (requires confirmation)
```bash
nextcloud_notes_update --id 123 --content "Updated content..." --confirm true
```

### Delete a note (requires confirmation unless direct order)
```bash
nextcloud_notes_delete --id 123 --confirm true
```

Or use direct order format (no confirmation needed):
```bash
elimina 123
```

### Get your notes settings
```bash
nextcloud_notes_settings
```

### Update settings (requires confirmation)
```bash
nextcloud_notes_settings_update --fileSuffix ".md" --confirm true
```

## Important Notes

1. **Concurrency control**: The API uses ETags for optimistic concurrency control. When updating notes, include the `etag` to prevent overwriting concurrent changes.

2. **Categories**: Categories are mapped to folders. Use "/" for subcategories (e.g., "Recipes/Dinner").

3. **File suffix**: By default, notes use `.txt`. Change to `.md` for Markdown support via settings.

4. **Read-only notes**: Some notes may be read-only (shared by others without edit permission).

5. **Synchronization**: This tool operates directly on Nextcloud. No local sync required.
