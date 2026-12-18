use iced::widget::{button, column, container, text, text_input, row, scrollable};
use iced::{Element, Length, Theme};
use rusqlite::Connection;
use std::fs;
use std::path::PathBuf;

pub fn main() -> iced::Result {
    iced::application("Notas — Apple Notes Aesthetic (Rust)", NotasApp::update, NotasApp::view)
        .theme(NotasApp::theme)
        .run()
}

#[derive(Debug, Clone)]
struct NoteModel {
    id: String,
    title: String,
    content: String,
    folder: String,
    pinned: bool,
}

struct NotasApp {
    search_query: String,
    selected_note_id: Option<String>,
    notes: Vec<NoteModel>,
    current_folder: String,
    db: Connection,
}

#[derive(Debug, Clone)]
enum Message {
    SearchChanged(String),
    SelectNote(String),
    ContentChanged(String),
    TitleChanged(String),
    NewNote,
    SelectFolder(String),
    TogglePin(String),
    DeleteNote(String),
}

impl Default for NotasApp {
    fn default() -> Self {
        let mut db_path = dirs::data_local_dir().unwrap_or_else(|| PathBuf::from("."));
        db_path.push("notas");
        let _ = fs::create_dir_all(&db_path);
        db_path.push("notas.db");

        let conn = Connection::open(db_path).expect("Failed to open SQLite database");
        conn.execute(
            "CREATE TABLE IF NOT EXISTS notes (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                folder TEXT NOT NULL,
                pinned INTEGER NOT NULL
            )",
            [],
        ).expect("Failed to create notes table");

        let count: i64 = conn.query_row("SELECT COUNT(*) FROM notes", [], |row| row.get(0)).unwrap_or(0);
        if count == 0 {
            conn.execute(
                "INSERT INTO notes (id, title, content, folder, pinned) VALUES (?1, ?2, ?3, ?4, ?5)",
                (&"1".to_string(), &"Bienvenido a Notas".to_string(), &"Explora la experiencia visual inspirada en Apple Notes con un backend ultrarrápido y seguro en Rust.".to_string(), &"Personal".to_string(), &1i32),
            ).ok();
            conn.execute(
                "INSERT INTO notes (id, title, content, folder, pinned) VALUES (?1, ?2, ?3, ?4, ?5)",
                (&"2".to_string(), &"Ideas de Proyectos".to_string(), &"Diseñar aplicaciones descentralizadas y cifradas localmente.".to_string(), &"Trabajo".to_string(), &0i32),
            ).ok();
        }

        let mut notes = Vec::new();
        {
            let mut stmt = conn.prepare("SELECT id, title, content, folder, pinned FROM notes").unwrap();
            let note_iter = stmt.query_map([], |row| {
                Ok(NoteModel {
                    id: row.get(0)?,
                    title: row.get(1)?,
                    content: row.get(2)?,
                    folder: row.get(3)?,
                    pinned: row.get::<_, i32>(4)? != 0,
                })
            }).unwrap();

            for note in note_iter {
                if let Ok(n) = note {
                    notes.push(n);
                }
            }
        }

        let first_id = notes.first().map(|n| n.id.clone());

        Self {
            search_query: String::new(),
            selected_note_id: first_id,
            notes,
            current_folder: "Todos".to_string(),
            db: conn,
        }
    }
}

impl NotasApp {
    fn update(&mut self, message: Message) {
        match message {
            Message::SearchChanged(query) => {
                self.search_query = query;
            }
            Message::SelectNote(id) => {
                self.selected_note_id = Some(id);
            }
            Message::SelectFolder(folder) => {
                self.current_folder = folder;
            }
            Message::ContentChanged(content) => {
                if let Some(ref id) = self.selected_note_id {
                    if let Some(note) = self.notes.iter_mut().find(|n| n.id == *id) {
                        note.content = content;
                        let _ = self.db.execute(
                            "UPDATE notes SET content = ?1 WHERE id = ?2",
                            (&note.content, &note.id),
                        );
                    }
                }
            }
            Message::TitleChanged(title) => {
                if let Some(ref id) = self.selected_note_id {
                    if let Some(note) = self.notes.iter_mut().find(|n| n.id == *id) {
                        note.title = title;
                        let _ = self.db.execute(
                            "UPDATE notes SET title = ?1 WHERE id = ?2",
                            (&note.title, &note.id),
                        );
                    }
                }
            }
            Message::TogglePin(id) => {
                if let Some(note) = self.notes.iter_mut().find(|n| n.id == id) {
                    note.pinned = !note.pinned;
                    let pinned_val = if note.pinned { 1i32 } else { 0i32 };
                    let _ = self.db.execute(
                        "UPDATE notes SET pinned = ?1 WHERE id = ?2",
                        (pinned_val, &note.id),
                    );
                }
            }
            Message::DeleteNote(id) => {
                let _ = self.db.execute("DELETE FROM notes WHERE id = ?1", [&id]);
                self.notes.retain(|n| n.id != id);
                if self.selected_note_id.as_deref() == Some(&id) {
                    self.selected_note_id = self.notes.first().map(|n| n.id.clone());
                }
            }
            Message::NewNote => {
                let id = uuid::Uuid::new_v4().to_string();
                let title = "Nueva nota".to_string();
                let content = "".to_string();
                let folder = if self.current_folder == "Todos" || self.current_folder == "Fijados" {
                    "Personal".to_string()
                } else {
                    self.current_folder.clone()
                };

                let _ = self.db.execute(
                    "INSERT INTO notes (id, title, content, folder, pinned) VALUES (?1, ?2, ?3, ?4, ?5)",
                    (&id, &title, &content, &folder, &0i32),
                );

                self.notes.push(NoteModel {
                    id: id.clone(),
                    title,
                    content,
                    folder,
                    pinned: false,
                });
                self.selected_note_id = Some(id);
            }
        }
    }

    fn view(&self) -> Element<'_, Message> {
        let folders_title = text("Carpetas").size(14);
        let f_todos = button("📁 Todos").on_press(Message::SelectFolder("Todos".to_string()));
        let f_fijados = button("📌 Fijados").on_press(Message::SelectFolder("Fijados".to_string()));
        let f_personal = button("📂 Personal").on_press(Message::SelectFolder("Personal".to_string()));
        let f_trabajo = button("📂 Trabajo").on_press(Message::SelectFolder("Trabajo".to_string()));

        let sidebar_folders = container(
            column![folders_title, f_todos, f_fijados, f_personal, f_trabajo]
                .spacing(8)
                .padding(12)
        )
        .width(Length::Fixed(200.0))
        .height(Length::Fill);

        let search_bar = text_input("Buscar...", &self.search_query)
            .on_input(Message::SearchChanged)
            .padding(8);

        let new_btn = button("+ Nueva Nota").on_press(Message::NewNote);

        let filtered_notes: Vec<&NoteModel> = self.notes
            .iter()
            .filter(|n| {
                let matches_folder = match self.current_folder.as_str() {
                    "Todos" => true,
                    "Fijados" => n.pinned,
                    f => n.folder == f,
                };
                let matches_search = self.search_query.is_empty() ||
                    n.title.to_lowercase().contains(&self.search_query.to_lowercase()) ||
                    n.content.to_lowercase().contains(&self.search_query.to_lowercase());
                matches_folder && matches_search
            })
            .collect();

        let mut notes_list_col = column![].spacing(6);
        for note in filtered_notes {
            let is_selected = self.selected_note_id.as_ref() == Some(&note.id);
            let indicator = if is_selected { "▶ " } else { "" };
            let pin_icon = if note.pinned { "📌 " } else { "" };
            let label = format!("{}{}{}", indicator, pin_icon, note.title);
            let id = note.id.clone();
            notes_list_col = notes_list_col.push(
                button(text(label)).on_press(Message::SelectNote(id))
            );
        }

        let notes_pane = container(
            column![search_bar, new_btn, scrollable(notes_list_col)]
                .spacing(12)
                .padding(12)
        )
        .width(Length::Fixed(260.0))
        .height(Length::Fill);

        let active_note = self.selected_note_id
            .as_ref()
            .and_then(|id| self.notes.iter().find(|n| n.id == *id));

        let editor_pane = if let Some(note) = active_note {
            let note_id_pin = note.id.clone();
            let note_id_del = note.id.clone();
            let pin_label = if note.pinned { "Desfijar" } else { "Fijar" };

            let title_input = text_input("Título de la nota...", &note.title)
                .on_input(Message::TitleChanged)
                .padding(8);

            let toolbar_row = row![
                button(pin_label).on_press(Message::TogglePin(note_id_pin)),
                button("🗑 Eliminar").on_press(Message::DeleteNote(note_id_del)),
            ].spacing(10);

            let content_input = text_input("Escribe tu contenido aquí...", &note.content)
                .on_input(Message::ContentChanged)
                .padding(10);

            container(
                column![toolbar_row, title_input, content_input]
                    .spacing(15)
                    .padding(20)
            )
            .width(Length::Fill)
            .height(Length::Fill)
        } else {
            container(text("Selecciona una nota para ver su contenido").size(16))
                .width(Length::Fill)
                .height(Length::Fill)
                .padding(20)
        };

        let main_row = row![sidebar_folders, notes_pane, editor_pane];

        container(main_row)
            .width(Length::Fill)
            .height(Length::Fill)
            .into()
    }

    fn theme(&self) -> Theme {
        Theme::Dark
    }
}
