# 📝 Nextcloud Notes for OpenClaw

A powerful skill for OpenClaw that lets you manage your Nextcloud Notes directly from your AI agent. Create, read, update, delete, and search notes seamlessly.

![Nextcloud Notes](https://img.shields.io/badge/Nextcloud-Notes-blue?style=for-the-badge&logo=nextcloud)

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📋 **List Notes** | Browse all your notes with categories and metadata |
| 🔍 **Search Notes** | Find content across titles and body text |
| 📖 **Read Notes** | Get full content of any note |
| ✏️ **Create Notes** | Create new notes with Markdown support |
| 🔄 **Update Notes** | Edit existing notes (requires confirmation) |
| 🗑️ **Delete Notes** | Remove notes (confirmation required) |
| ⚙️ **Settings** | Configure notes path and file suffix |

## 🚀 Quick Start

### Prerequisites

- OpenClaw installed
- Nextcloud server with Notes app enabled
- CalDAV credentials configured (or provide explicit config)

### Installation

```bash
# Install via ClawHub (recommended)
clawhub install nextcloud-notes

# Or manually: copy to your skills folder
cp -r nextcloud-notes ~/.openclaw/skills/
```

### Configuration

This skill automatically uses your existing CalDAV configuration:

```bash
# Your credentials should be in:
~/.config/vdirsyncer/config
~/.config/vdirsyncer/password
```

Or create a custom config:

```json
// ~/.config/nextcloud-notes/config
{
  "server": "https://cloud.yourserver.com",
  "username": "your-username",
  "password": "your-password-or-app-token",
  "notesPath": "/index.php/apps/notes/api/v1"
}
```

## 📖 Usage Examples

### List all notes

```
nextcloud_notes_list
```

### Search for notes

```
nextcloud_notes_search --query "recipe"
```

### Get a specific note

```
nextcloud_notes_get --id 123
```

### Create a new note

```
nextcloud_notes_create --title "My Note" --content "Hello World!" --category "Personal"
```

### Update a note (confirmation required)

```
nextcloud_notes_update --id 123 --content "Updated content..." --confirm true
```

### Delete a note

```
nextcloud_notes_delete --id 123 --confirm true
```

Or use direct commands (no confirmation needed):

```
elimina 123
```

## 🔐 Security & Privacy

| Aspect | Status |
|--------|--------|
| Your credentials | **Never** shared or uploaded |
| Your notes | **Never** accessed without permission |
| Code | Open source and auditable |

**Important:** Your Nextcloud URL, username, and password are stored locally and never leave your machine. The skill reads them from your existing CalDAV configuration.

## 📂 File Structure

```
nextcloud-notes/
├── SKILL.md           # Full documentation
├── _meta.json         # Skill metadata
├── index.ts          # Entry point
├── src/
│   ├── client.ts      # Nextcloud API client
│   └── tools.ts       # OpenClaw tool definitions
└── README.md          # This file
```

## 🔧 API Reference

### Endpoints Used

| Operation | Method | Endpoint |
|-----------|--------|----------|
| List | GET | `/notes` |
| Get | GET | `/notes/{id}` |
| Create | POST | `/notes` |
| Update | PUT | `/notes/{id}` |
| Delete | DELETE | `/notes/{id}` |
| Settings | GET/PUT | `/settings` |

### Note Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| `id` | integer | Unique identifier |
| `title` | string | Note title (filename) |
| `content` | string | Note content (Markdown) |
| `category` | string | Category/folder |
| `favorite` | boolean | Favorite flag |
| `modified` | integer | Unix timestamp |
| `etag` | string | Concurrency control |
| `readonly` | boolean | Read-only flag |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

MIT License - feel free to use and modify.

## 🙏 Acknowledgments

- [Nextcloud](https://nextcloud.com/) for the Notes API
- [OpenClaw](https://openclaw.ai/) for the agent framework

---

**Made with 🔮 by Elias Molins**
