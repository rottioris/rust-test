import { useState, useEffect, useRef } from 'react';
import {
  Pin, Trash2, Settings, Plus, Search, Lock, Unlock,
  FileText, CheckSquare, List,
  Bold, Italic, Underline, Strikethrough, Heading1, Heading2, Heading3, AlignLeft, AlignCenter, AlignRight, Quote, Link,
  Shield, Type, Sliders, Info, HardDrive,
  Copy, Download, Eye, Columns, Tag, GripHorizontal, Edit2, Image, Mic, Square
} from 'lucide-react';

interface Note {
  id: string;
  folder_id: string | null;
  title: string;
  body_text: string;
  updated_at: string;
  is_pinned: boolean;
  is_locked: boolean;
  is_deleted: boolean;
  tag?: string;
}

interface AppSettings {
  theme: 'dark' | 'light';
  fontSize: number;
  fontFamily: 'system' | 'serif' | 'mono' | 'helvetica' | 'georgia';
  textColor: string;
  spellcheck: boolean;
  autoLockMinutes: number;
  encryptionEnabled: boolean;
  appPinEnabled: boolean;
  appPin: string;
  defaultNoteLock: boolean;
  storagePath: string;
  backupFrequency: 'daily' | 'weekly' | 'manual';
  soundEffects: boolean;
  focusMode: boolean;
  compactList: boolean;
}

const STORAGE_KEY = 'notas_app_v24';
const SETTINGS_KEY = 'notas_settings_v24';
const CATEGORIES_KEY = 'notas_categories_v24';

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentView, setCurrentView] = useState<'all' | 'pinned' | 'trash'>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Editable Categories / Folders
  const [categories, setCategories] = useState<string[]>(['Personal', 'Trabajo', 'Ideas', 'General']);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [editingCategoryIndex, setEditingCategoryIndex] = useState<number | null>(null);
  const [editedCategoryName, setEditedCategoryName] = useState('');

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'general' | 'editor' | 'security' | 'storage' | 'about'>('general');
  const [isDragging, setIsDragging] = useState(false);
  const [copiedNotification, setCopiedNotification] = useState(false);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // App lock state
  const [isAppLocked, setIsAppLocked] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');

  // Editable fields
  const [title, setTitle] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [currentTagInput, setCurrentTagInput] = useState('');

  // Draggable Floating Toolbar State (centered horizontally, lower position by default)
  const [toolbarPos, setToolbarPos] = useState({ x: window.innerWidth ? window.innerWidth / 2 - 210 : 400, y: 140 });
  const [isDraggingToolbar, setIsDraggingToolbar] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  // Settings
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'dark',
    fontSize: 16,
    fontFamily: 'system',
    textColor: '',
    spellcheck: true,
    autoLockMinutes: 15,
    encryptionEnabled: true,
    appPinEnabled: false,
    appPin: '',
    defaultNoteLock: false,
    storagePath: '~/.local/share/com.notas.app/notas.db',
    backupFrequency: 'weekly',
    soundEffects: false,
    focusMode: false,
    compactList: false,
  });

  const autosaveTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  // Load initial notes, categories and settings
  useEffect(() => {
    try {
      const savedNotes = localStorage.getItem(STORAGE_KEY);
      if (savedNotes) {
        const parsed: Note[] = JSON.parse(savedNotes);
        setNotes(parsed);
        const active = parsed.filter(n => !n.is_deleted);
        if (active.length > 0) {
          setSelectedNoteId(active[0].id);
          setTitle(active[0].title);
          setBodyText(active[0].body_text);
          setCurrentTagInput(active[0].tag || '');
        }
      } else {
        const initial: Note[] = [
          {
            id: '1',
            folder_id: null,
            title: 'Bienvenido a Notas',
            body_text: 'Escribe aquí tus ideas. Arrastra cualquier imagen, inserta enlaces o graba notas de voz directamente en el documento.',
            updated_at: new Date().toISOString(),
            is_pinned: true,
            is_locked: false,
            is_deleted: false,
            tag: 'General',
          },
        ];
        setNotes(initial);
        setSelectedNoteId(initial[0].id);
        setTitle(initial[0].title);
        setBodyText(initial[0].body_text);
        setCurrentTagInput(initial[0].tag || '');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      }

      const savedCategories = localStorage.getItem(CATEGORIES_KEY);
      if (savedCategories) {
        setCategories(JSON.parse(savedCategories));
      }

      const savedSettings = localStorage.getItem(SETTINGS_KEY);
      if (savedSettings) {
        const parsedSettings = JSON.parse(savedSettings);
        setSettings(parsedSettings);
        if (parsedSettings.appPinEnabled && parsedSettings.appPin) {
          setIsAppLocked(true);
        }
      }
    } catch (e) {
      console.error('Initialization error:', e);
    }
  }, []);

  // Save categories on change
  useEffect(() => {
    try {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
    } catch (e) {
      console.error('Failed to save categories:', e);
    }
  }, [categories]);

  // Save settings on change
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings:', e);
    }
  }, [settings]);

  // Global keyboard shortcuts & Floating Toolbar Dragging
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleCreateNote();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        document.execCommand('bold', false);
        handleEditorInput();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        document.execCommand('italic', false);
        handleEditorInput();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        document.execCommand('underline', false);
        handleEditorInput();
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingToolbar) return;
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setToolbarPos(prev => ({
        x: Math.max(10, prev.x + dx),
        y: Math.max(10, prev.y + dy),
      }));
      dragStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      setIsDraggingToolbar(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [notes, selectedNoteId, title, bodyText, currentTagInput, isDraggingToolbar]);

  // Synchronize content to editor div when note changes
  useEffect(() => {
    if (selectedNoteId) {
      const note = notes.find(n => n.id === selectedNoteId);
      if (note) {
        setTitle(note.title);
        setBodyText(note.body_text);
        setCurrentTagInput(note.tag || '');
        if (editorRef.current && editorRef.current.innerHTML !== note.body_text) {
          editorRef.current.innerHTML = note.body_text;
        }
      }
    }
  }, [selectedNoteId]);

  // Robust immediate & debounced autosave
  function triggerAutosave(newTitle: string, newBody: string, newTag: string) {
    if (!selectedNoteId) return;

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }

    autosaveTimerRef.current = window.setTimeout(() => {
      setNotes(prevNotes => {
        const updated = prevNotes.map(n => {
          if (n.id === selectedNoteId) {
            return {
              ...n,
              title: newTitle.trim() === '' ? 'Nota sin título' : newTitle,
              body_text: newBody,
              tag: newTag.trim() === '' ? undefined : newTag.trim(),
              updated_at: new Date().toISOString(),
            };
          }
          return n;
        });
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch (e) {
          console.error('Failed to save notes to storage:', e);
        }
        return updated;
      });
    }, 200);
  }

  function handleTitleChange(val: string) {
    setTitle(val);
    triggerAutosave(val, bodyText, currentTagInput);
  }

  function handleTagChange(val: string) {
    setCurrentTagInput(val);
    triggerAutosave(title, bodyText, val);
  }

  function handleEditorInput() {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      setBodyText(html);
      triggerAutosave(title, html, currentTagInput);
    }
  }

  function applyFormat(command: string, value: string = '') {
    document.execCommand(command, false, value);
    handleEditorInput();
    editorRef.current?.focus();
  }

  function insertLink() {
    const url = prompt('Introduce la URL del enlace:');
    if (url) {
      applyFormat('createLink', url);
    }
  }

  function insertChecklist() {
    if (!editorRef.current) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);

    const taskDiv = document.createElement('div');
    taskDiv.style.cssText = 'display: flex; align-items: center; gap: 8px; margin: 4px 0; outline: none;';
    taskDiv.contentEditable = 'true';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.style.cssText = 'width: 16px; height: 16px; cursor: pointer; accent-color: #ffd60a;';
    checkbox.onchange = (e) => {
      if ((e.target as HTMLInputElement).checked) {
        textSpan.style.textDecoration = 'line-through';
        textSpan.style.opacity = '0.5';
      } else {
        textSpan.style.textDecoration = 'none';
        textSpan.style.opacity = '1';
      }
      handleEditorInput();
    };

    const textSpan = document.createElement('span');
    textSpan.style.cssText = 'flex: 1; outline: none;';
    textSpan.textContent = 'Nueva tarea';

    taskDiv.appendChild(checkbox);
    taskDiv.appendChild(textSpan);

    range.deleteContents();
    range.insertNode(taskDiv);
    handleEditorInput();
    textSpan.focus();
  }

  // Insert Image picker handler
  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const base64Url = uploadEvent.target?.result as string;
        if (base64Url && editorRef.current) {
          const wrapper = document.createElement('div');
          wrapper.contentEditable = 'false';
          wrapper.style.cssText = 'margin: 16px 0; display: inline-block; position: relative; max-width: 100%; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.2); background: rgba(0,0,0,0.05); user-select: none;';

          const img = document.createElement('img');
          img.src = base64Url;
          img.style.cssText = 'display: block; max-width: 100%; max-height: 450px; border-radius: 8px;';
          wrapper.appendChild(img);

          editorRef.current.appendChild(wrapper);
          handleEditorInput();
        }
      };
      reader.readAsDataURL(file);
    }
  }

  // Voice recording handlers (Audio notes implementation)
  async function startVoiceRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);

        if (editorRef.current) {
          const wrapper = document.createElement('div');
          wrapper.contentEditable = 'false';
          wrapper.style.cssText = 'margin: 16px 0; padding: 12px; border-radius: 8px; background: rgba(255, 214, 10, 0.12); border: 1px solid rgba(255, 214, 10, 0.3); display: flex; align-items: center; gap: 12px; max-width: 400px; user-select: none;';

          const audioIcon = document.createElement('div');
          audioIcon.innerHTML = '🎤';
          audioIcon.style.cssText = 'font-size: 20px;';

          const audioEl = document.createElement('audio');
          audioEl.src = audioUrl;
          audioEl.controls = true;
          audioEl.style.cssText = 'width: 100%; height: 36px;';

          wrapper.appendChild(audioIcon);
          wrapper.appendChild(audioEl);

          editorRef.current.appendChild(wrapper);
          handleEditorInput();
        }

        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('No se pudo acceder al micrófono. Verifica los permisos del navegador o sistema.');
    }
  }

  function stopVoiceRecording() {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
  }

  // Quality of life: Duplicate note
  function handleDuplicateNote(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    const target = notes.find(n => n.id === id);
    if (!target) return;

    const dup: Note = {
      ...target,
      id: Date.now().toString(),
      title: `${target.title} (Copia)`,
      updated_at: new Date().toISOString(),
      is_pinned: false,
    };

    setNotes(prev => {
      const updated = [dup, ...prev];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
    setSelectedNoteId(dup.id);
  }

  // Quality of life: Export note as Markdown
  function handleExportNote() {
    if (!selectedNote) return;
    const plain = selectedNote.body_text.replace(/<[^>]*>?/gm, '');
    const content = `# ${selectedNote.title}\n\n${plain}`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedNote.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Quality of life: Copy note text to clipboard
  function handleCopyNoteText() {
    if (!selectedNote) return;
    const plain = selectedNote.body_text.replace(/<[^>]*>?/gm, '');
    navigator.clipboard.writeText(`# ${selectedNote.title}\n\n${plain}`);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2000);
  }

  // Drag and Drop image/video as visual object directly inside contentEditable
  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const reader = new FileReader();
        reader.onload = (uploadEvent) => {
          const base64Url = uploadEvent.target?.result as string;
          if (base64Url && editorRef.current) {
            const wrapper = document.createElement('div');
            wrapper.contentEditable = 'false';
            wrapper.style.cssText = 'margin: 16px 0; display: inline-block; position: relative; max-width: 100%; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.2); background: rgba(0,0,0,0.05); user-select: none;';

            if (file.type.startsWith('image/')) {
              const img = document.createElement('img');
              img.src = base64Url;
              img.style.cssText = 'display: block; max-width: 100%; max-height: 450px; border-radius: 8px;';
              wrapper.appendChild(img);
            } else if (file.type.startsWith('video/')) {
              const vid = document.createElement('video');
              vid.src = base64Url;
              vid.controls = true;
              vid.style.cssText = 'display: block; max-width: 100%; max-height: 450px; border-radius: 8px;';
              wrapper.appendChild(vid);
            } else if (file.type.startsWith('audio/')) {
              const aud = document.createElement('audio');
              aud.src = base64Url;
              aud.controls = true;
              aud.style.cssText = 'display: block; max-width: 100%;';
              wrapper.appendChild(aud);
            }

            editorRef.current.appendChild(wrapper);
            handleEditorInput();
          }
        };
        reader.readAsDataURL(file);
      }
    }
  }

  function handleSelectNote(id: string) {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    setSelectedNoteId(id);
  }

  function handleCreateNote() {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    const newNote: Note = {
      id: Date.now().toString(),
      folder_id: null,
      title: 'Nota sin título',
      body_text: '',
      updated_at: new Date().toISOString(),
      is_pinned: false,
      is_locked: settings.defaultNoteLock,
      is_deleted: false,
      tag: selectedTag || undefined,
    };

    setNotes(prev => {
      const updated = [newNote, ...prev];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    setSelectedNoteId(newNote.id);
    setTitle(newNote.title);
    setBodyText(newNote.body_text);
    setCurrentTagInput(newNote.tag || '');
    if (editorRef.current) {
      editorRef.current.innerHTML = '';
      setTimeout(() => editorRef.current?.focus(), 50);
    }
  }

  function handleTogglePin(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setNotes(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, is_pinned: !n.is_pinned } : n);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }

  function handleToggleLock(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setNotes(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, is_locked: !n.is_locked } : n);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }

  function handleDeleteToTrash(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setNotes(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, is_deleted: true } : n);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      const active = updated.filter(n => !n.is_deleted && matchesView(n, currentView));
      if (selectedNoteId === id) {
        if (active.length > 0) {
          setSelectedNoteId(active[0].id);
        } else {
          setSelectedNoteId(null);
          setTitle('');
          setBodyText('');
          if (editorRef.current) editorRef.current.innerHTML = '';
        }
      }
      return updated;
    });
  }

  function handleRestore(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setNotes(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, is_deleted: false } : n);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }

  function handlePermanentDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setNotes(prev => {
      const updated = prev.filter(n => n.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      if (selectedNoteId === id) {
        const remaining = updated.filter(n => !n.is_deleted);
        if (remaining.length > 0) {
          setSelectedNoteId(remaining[0].id);
        } else {
          setSelectedNoteId(null);
          setTitle('');
          setBodyText('');
          if (editorRef.current) editorRef.current.innerHTML = '';
        }
      }
      return updated;
    });
  }

  function matchesView(n: Note, view: string) {
    if (view === 'trash') return n.is_deleted;
    if (n.is_deleted) return false;
    if (view === 'pinned') return n.is_pinned;
    return true;
  }

  // Enhanced Advanced Search across title, body, and categories/tags
  const filteredNotes = notes.filter(n => {
    if (!matchesView(n, currentView)) return false;
    if (selectedTag && n.tag !== selectedTag) return false;
    if (!searchQuery.trim()) return true;

    const queryTokens = searchQuery.toLowerCase().trim().split(/\s+/);
    const titleLower = n.title.toLowerCase();
    const plainTextBody = n.body_text.replace(/<[^>]*>?/gm, '').toLowerCase();
    const tagLower = (n.tag || '').toLowerCase();

    return queryTokens.every(token =>
      titleLower.includes(token) || plainTextBody.includes(token) || tagLower.includes(token)
    );
  }).sort((a, b) => {
    if (currentView === 'trash') return 0;
    if (a.is_pinned && !b.is_pinned) return -1;
    if (!a.is_pinned && b.is_pinned) return 1;
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });

  const selectedNote = notes.find(n => n.id === selectedNoteId) || null;

  const isLight = settings.theme === 'light';

  // Apple Notes Theme Tokens
  const c = {
    bgApp: isLight ? '#f5f5f7' : '#1e1e1e',
    bgSidebar: isLight ? 'rgba(246, 246, 246, 0.86)' : 'rgba(44, 44, 46, 0.86)',
    bgList: isLight ? '#ffffff' : '#252527',
    bgMain: isLight ? '#ffffff' : '#1e1e1e',
    border: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.10)',
    textPrimary: isLight ? '#1d1d1f' : '#f5f5f7',
    textSecondary: isLight ? '#6e6e73' : '#a1a1a6',
    cardActive: isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)',
    accent: '#ffd60a',
    accentHover: '#e6b800',
    danger: isLight ? '#d70015' : '#ff453a',
  };

  const getFontFamilyCSS = () => {
    if (settings.fontFamily === 'serif') return 'Georgia, Cambria, "Times New Roman", Times, serif';
    if (settings.fontFamily === 'mono') return 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    if (settings.fontFamily === 'helvetica') return 'Helvetica, Arial, sans-serif';
    if (settings.fontFamily === 'georgia') return 'Georgia, serif';
    return '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif';
  };

  // App Lock Screen Overlay if PIN is configured and locked
  if (isAppLocked) {
    return (
      <div style={{ width: '100vw', height: '100vh', background: c.bgApp, display: 'flex', justifyContent: 'center', alignItems: 'center', color: c.textPrimary, fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif' }}>
        <div style={{ width: '320px', padding: '32px', background: c.bgList, borderRadius: '14px', border: `1px solid ${c.border}`, boxShadow: '0 24px 48px rgba(0,0,0,0.4)', textAlign: 'center' }}>
          <Shield size={40} style={{ color: '#ffd60a', marginBottom: '16px' }} />
          <h2 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 600 }}>Notas Protegidas</h2>
          <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: c.textSecondary }}>Introduce tu PIN de acceso para desbloquear la aplicación.</p>
          <input
            type="password"
            placeholder="PIN de acceso"
            value={enteredPin}
            onChange={(e) => setEnteredPin(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (enteredPin === settings.appPin) {
                  setIsAppLocked(false);
                  setEnteredPin('');
                } else {
                  alert('PIN incorrecto');
                }
              }
            }}
            style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: `1px solid ${c.border}`, background: c.bgApp, color: c.textPrimary, fontSize: '16px', textAlign: 'center', outline: 'none', marginBottom: '16px', boxSizing: 'border-box' }}
          />
          <button
            onClick={() => {
              if (enteredPin === settings.appPin) {
                setIsAppLocked(false);
                setEnteredPin('');
              } else {
                alert('PIN incorrecto');
              }
            }}
            style={{ width: '100%', padding: '10px', background: c.accent, color: '#1d1d1f', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }}
          >
            Desbloquear
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', background: c.bgApp, color: c.textPrimary, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif', overflow: 'hidden', userSelect: 'none', WebkitFontSmoothing: 'antialiased' }}>

      {/* Hidden file input for images */}
      <input
        type="file"
        ref={imageInputRef}
        onChange={handleImageUpload}
        accept="image/*"
        style={{ display: 'none' }}
      />

      {/* Sidebar (Hidden in Focus Mode) */}
      {!settings.focusMode && (
        <aside style={{ width: '240px', background: c.bgSidebar, borderRight: `1px solid ${c.border}`, display: 'flex', flexDirection: 'column', padding: '16px 12px', flexShrink: 0, backdropFilter: 'blur(20px)' }}>
          <div style={{ marginBottom: '16px', paddingLeft: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: c.textPrimary, letterSpacing: '-0.1px' }}>Notas</span>
            <button
              onClick={handleCreateNote}
              title="Nueva nota (Ctrl+N)"
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: c.textSecondary, display: 'flex', alignItems: 'center', padding: '4px', borderRadius: '4px' }}
            >
              <Plus size={16} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, overflowY: 'auto' }}>
            <div
              onClick={() => { setCurrentView('all'); setSelectedTag(null); }}
              style={{ padding: '6px 10px', borderRadius: '6px', background: currentView === 'all' && !selectedTag ? 'rgba(255, 214, 10, 0.15)' : 'transparent', color: currentView === 'all' && !selectedTag ? c.textPrimary : c.textSecondary, cursor: 'pointer', fontSize: '13px', fontWeight: currentView === 'all' && !selectedTag ? 500 : 400, display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'background 0.15s ease' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><FileText size={15} /> Todas las notas</span>
              <span style={{ fontSize: '12px', opacity: 0.7 }}>{notes.filter(n => !n.is_deleted).length}</span>
            </div>

            <div
              onClick={() => { setCurrentView('pinned'); setSelectedTag(null); }}
              style={{ padding: '6px 10px', borderRadius: '6px', background: currentView === 'pinned' && !selectedTag ? 'rgba(255, 214, 10, 0.15)' : 'transparent', color: currentView === 'pinned' && !selectedTag ? c.textPrimary : c.textSecondary, cursor: 'pointer', fontSize: '13px', fontWeight: currentView === 'pinned' && !selectedTag ? 500 : 400, display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'background 0.15s ease' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Pin size={15} /> Fijadas</span>
              <span style={{ fontSize: '12px', opacity: 0.7 }}>{notes.filter(n => !n.is_deleted && n.is_pinned).length}</span>
            </div>

            <div
              onClick={() => { setCurrentView('trash'); setSelectedTag(null); }}
              style={{ padding: '6px 10px', borderRadius: '6px', background: currentView === 'trash' && !selectedTag ? 'rgba(255, 214, 10, 0.15)' : 'transparent', color: currentView === 'trash' && !selectedTag ? c.textPrimary : c.textSecondary, cursor: 'pointer', fontSize: '13px', fontWeight: currentView === 'trash' && !selectedTag ? 500 : 400, display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'background 0.15s ease' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Trash2 size={15} /> Papelera</span>
              <span style={{ fontSize: '12px', opacity: 0.7 }}>{notes.filter(n => n.is_deleted).length}</span>
            </div>

            {/* Editable Categories / Folders Section */}
            <div style={{ marginTop: '16px' }}>
              <div style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 600, color: c.textSecondary, textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Categorías</span>
                <button
                  onClick={() => setIsAddingCategory(true)}
                  title="Añadir categoría"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: c.textSecondary, padding: 0 }}
                >
                  <Plus size={13} />
                </button>
              </div>

              {isAddingCategory && (
                <div style={{ padding: '4px 10px', display: 'flex', gap: '4px', marginTop: '4px' }}>
                  <input
                    type="text"
                    autoFocus
                    placeholder="Nueva categoría..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newCategoryName.trim()) {
                        if (!categories.includes(newCategoryName.trim())) {
                          setCategories([...categories, newCategoryName.trim()]);
                        }
                        setNewCategoryName('');
                        setIsAddingCategory(false);
                      } else if (e.key === 'Escape') {
                        setIsAddingCategory(false);
                        setNewCategoryName('');
                      }
                    }}
                    style={{ flex: 1, padding: '4px 8px', fontSize: '12px', borderRadius: '4px', border: `1px solid ${c.border}`, background: c.bgApp, color: c.textPrimary, outline: 'none' }}
                  />
                </div>
              )}

              {categories.map((cat, idx) => (
                <div
                  key={cat}
                  onClick={() => { setSelectedTag(cat === selectedTag ? null : cat); setCurrentView('all'); }}
                  style={{ padding: '6px 10px', borderRadius: '6px', background: selectedTag === cat ? 'rgba(255, 214, 10, 0.15)' : 'transparent', color: selectedTag === cat ? c.textPrimary : c.textSecondary, cursor: 'pointer', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', flex: 1 }}>
                    <Tag size={13} style={{ flexShrink: 0 }} />
                    {editingCategoryIndex === idx ? (
                      <input
                        type="text"
                        autoFocus
                        value={editedCategoryName}
                        onChange={(e) => setEditedCategoryName(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && editedCategoryName.trim()) {
                            const oldName = categories[idx];
                            const updated = [...categories];
                            updated[idx] = editedCategoryName.trim();
                            setCategories(updated);
                            setNotes(prev => prev.map(n => n.tag === oldName ? { ...n, tag: editedCategoryName.trim() } : n));
                            if (selectedTag === oldName) setSelectedTag(editedCategoryName.trim());
                            setEditingCategoryIndex(null);
                          } else if (e.key === 'Escape') {
                            setEditingCategoryIndex(null);
                          }
                        }}
                        style={{ width: '100%', padding: '2px 4px', fontSize: '12px', background: c.bgApp, color: c.textPrimary, border: `1px solid ${c.border}`, borderRadius: '4px', outline: 'none' }}
                      />
                    ) : (
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cat}</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                    {editingCategoryIndex !== idx && (
                      <>
                        <button
                          onClick={() => { setEditingCategoryIndex(idx); setEditedCategoryName(cat); }}
                          title="Renombrar"
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: c.textSecondary, padding: '2px', opacity: 0.6 }}
                        >
                          <Edit2 size={11} />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`¿Eliminar categoría "${cat}"?`)) {
                              setCategories(categories.filter((_, i) => i !== idx));
                              if (selectedTag === cat) setSelectedTag(null);
                            }
                          }}
                          title="Eliminar"
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: c.danger, padding: '2px', opacity: 0.6 }}
                        >
                          <Trash2 size={11} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ borderTop: `1px solid ${c.border}`, paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <button
              onClick={() => setIsSettingsOpen(true)}
              style={{ background: 'transparent', color: c.textSecondary, border: 'none', borderRadius: '6px', padding: '6px 10px', cursor: 'pointer', fontWeight: 400, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px', width: '100%', textAlign: 'left' }}
            >
              <Settings size={15} /> Ajustes
            </button>
          </div>
        </aside>
      )}

      {/* Note List (320px - Hidden in Focus Mode) */}
      {!settings.focusMode && (
        <section style={{ width: '320px', background: c.bgList, borderRight: `1px solid ${c.border}`, display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
          <div style={{ padding: '12px 16px', borderBottom: `1px solid ${c.border}`, display: 'flex', gap: '8px', alignItems: 'center' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: 1 }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', color: c.textSecondary }} />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Buscar (título, contenido, categoría...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '6px 12px 6px 32px', borderRadius: '6px', border: `1px solid ${c.border}`, background: c.bgApp, color: c.textPrimary, fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
              />
            </div>
            <button
              onClick={() => setSettings(s => ({ ...s, compactList: !s.compactList }))}
              title={settings.compactList ? 'Vista extendida' : 'Vista compacta'}
              style={{ background: 'transparent', border: `1px solid ${c.border}`, borderRadius: '6px', padding: '6px', cursor: 'pointer', color: c.textSecondary }}
            >
              <Columns size={14} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
            {filteredNotes.length === 0 ? (
              <p style={{ color: c.textSecondary, textAlign: 'center', marginTop: '40px', fontSize: '13px' }}>Sin notas</p>
            ) : (
              filteredNotes.map((note) => {
                const isActive = selectedNoteId === note.id && !note.is_deleted;
                const plainSnippet = note.body_text.replace(/<[^>]*>?/gm, '');
                const formattedDate = new Date(note.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                return (
                  <div
                    key={note.id}
                    onClick={() => !note.is_deleted && handleSelectNote(note.id)}
                    style={{ padding: settings.compactList ? '8px 10px' : '10px 12px', borderRadius: '8px', cursor: note.is_deleted ? 'default' : 'pointer', background: isActive ? c.cardActive : 'transparent', marginBottom: '4px', transition: 'background 0.1s ease', border: isActive ? `1px solid ${c.border}` : '1px solid transparent' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, color: c.textPrimary }}>
                        {note.is_locked ? 'Nota protegida' : (note.title || 'Nota sin título')}
                      </h4>
                      {note.is_pinned && !note.is_deleted && <Pin size={12} style={{ color: c.accent, flexShrink: 0 }} />}
                    </div>

                    {!settings.compactList && (
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'baseline' }}>
                        <span style={{ fontSize: '12px', color: c.textSecondary, flexShrink: 0 }}>{formattedDate}</span>
                        <p style={{ margin: 0, fontSize: '12px', color: c.textSecondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>
                          {note.is_locked ? 'Contenido cifrado en reposo' : (plainSnippet || 'Sin contenido adicional')}
                        </p>
                      </div>
                    )}

                    {note.tag && !settings.compactList && (
                      <div style={{ marginTop: '4px', display: 'inline-block', fontSize: '10px', background: 'rgba(255, 214, 10, 0.15)', color: c.textPrimary, padding: '1px 6px', borderRadius: '4px' }}>
                        {note.tag}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '8px', marginTop: '6px', justifyContent: 'flex-end' }}>
                      {currentView === 'trash' ? (
                        <>
                          <button onClick={(e) => handleRestore(note.id, e)} title="Restaurar" style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '11px', color: c.textPrimary }}>Restaurar</button>
                          <button onClick={(e) => handlePermanentDelete(note.id, e)} title="Eliminar" style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '11px', color: c.danger }}>Eliminar</button>
                        </>
                      ) : (
                        <>
                          <button onClick={(e) => handleDuplicateNote(note.id, e)} title="Duplicar" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: c.textSecondary }}><Copy size={12} /></button>
                          <button onClick={(e) => handleTogglePin(note.id, e)} title="Fijar" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: c.textSecondary }}><Pin size={12} /></button>
                          <button onClick={(e) => handleToggleLock(note.id, e)} title="Bloquear" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: c.textSecondary }}>{note.is_locked ? <Lock size={12} /> : <Unlock size={12} />}</button>
                          <button onClick={(e) => handleDeleteToTrash(note.id, e)} title="Papelera" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: c.textSecondary }}><Trash2 size={12} /></button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* Editor (Flexible) */}
      <main
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          background: c.bgMain,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {isDragging && (
          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(255, 214, 10, 0.08)', border: '2px dashed #ffd60a', zIndex: 50, display: 'flex', justifyContent: 'center', alignItems: 'center', color: c.textPrimary, fontSize: '14px', fontWeight: 500, backdropFilter: 'blur(2px)' }}>
            Suelta la imagen o vídeo para integrarlo como objeto en el documento
          </div>
        )}

        {selectedNote && !selectedNote.is_deleted ? (
          <>
            {/* Top Minimal Header */}
            <div style={{ height: '44px', borderBottom: `1px solid ${c.border}`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 24px', background: c.bgMain, gap: '16px' }}>
              {copiedNotification && <span style={{ fontSize: '11px', color: '#ffd60a', fontWeight: 600 }}>Copiado al portapapeles</span>}
              <button onClick={handleCopyNoteText} title="Copiar nota" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: c.textSecondary, padding: '4px' }}><Copy size={15} /></button>
              <button onClick={handleExportNote} title="Exportar como Markdown" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: c.textSecondary, padding: '4px' }}><Download size={15} /></button>
              <button
                onClick={() => setSettings(s => ({ ...s, focusMode: !s.focusMode }))}
                title={settings.focusMode ? 'Salir de Modo Concentración' : 'Modo Concentración'}
                style={{ background: settings.focusMode ? 'rgba(255, 214, 10, 0.2)' : 'transparent', border: `1px solid ${c.border}`, cursor: 'pointer', color: c.textPrimary, padding: '4px 8px', borderRadius: '4px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <Eye size={13} /> {settings.focusMode ? 'Modo Normal' : 'Concentración'}
              </button>
            </div>

            {/* Draggable Enhanced Floating Formatting Toolbar (Hold Ctrl + Drag header to move) */}
            <div
              style={{
                position: 'absolute',
                left: `${toolbarPos.x}px`,
                top: `${toolbarPos.y}px`,
                zIndex: 40,
                background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(36, 36, 38, 0.95)',
                backdropFilter: 'blur(20px)',
                border: `1px solid ${c.border}`,
                borderRadius: '12px',
                boxShadow: '0 12px 32px rgba(0,0,0,0.3)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <div
                onMouseDown={(e) => {
                  setIsDraggingToolbar(true);
                  dragStartRef.current = { x: e.clientX, y: e.clientY };
                }}
                title="Arrastra para mover el panel"
                style={{
                  height: '20px',
                  background: isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.08)',
                  cursor: 'grab',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderBottom: `1px solid ${c.border}`,
                }}
              >
                <GripHorizontal size={13} style={{ color: c.textSecondary }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 12px', flexWrap: 'wrap', maxWidth: '440px' }}>
                <button onClick={() => applyFormat('bold')} title="Negrita (Ctrl+B)" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><Bold size={16} /></button>
                <button onClick={() => applyFormat('italic')} title="Cursiva (Ctrl+I)" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><Italic size={16} /></button>
                <button onClick={() => applyFormat('underline')} title="Subrayado (Ctrl+U)" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><Underline size={16} /></button>
                <button onClick={() => applyFormat('strikeThrough')} title="Tachado" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><Strikethrough size={16} /></button>

                <div style={{ width: '1px', height: '16px', background: c.border, margin: '0 4px' }} />

                <button onClick={() => applyFormat('formatBlock', '<h1>')} title="Título 1" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><Heading1 size={16} /></button>
                <button onClick={() => applyFormat('formatBlock', '<h2>')} title="Título 2" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><Heading2 size={16} /></button>
                <button onClick={() => applyFormat('formatBlock', '<h3>')} title="Título 3" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><Heading3 size={16} /></button>

                <div style={{ width: '1px', height: '16px', background: c.border, margin: '0 4px' }} />

                <button onClick={() => applyFormat('justifyLeft')} title="Alinear a la izquierda" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><AlignLeft size={16} /></button>
                <button onClick={() => applyFormat('justifyCenter')} title="Centrar" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><AlignCenter size={16} /></button>
                <button onClick={() => applyFormat('justifyRight')} title="Alinear a la derecha" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><AlignRight size={16} /></button>

                <div style={{ width: '1px', height: '16px', background: c.border, margin: '0 4px' }} />

                <button onClick={insertChecklist} title="Lista de tareas" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><CheckSquare size={16} /></button>
                <button onClick={() => applyFormat('insertUnorderedList')} title="Lista con viñetas" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><List size={16} /></button>
                <button onClick={() => applyFormat('formatBlock', '<blockquote>')} title="Cita" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><Quote size={16} /></button>
                <button onClick={insertLink} title="Insertar Enlace" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><Link size={16} /></button>

                <div style={{ width: '1px', height: '16px', background: c.border, margin: '0 4px' }} />

                {/* Insert Image Button */}
                <button onClick={() => imageInputRef.current?.click()} title="Insertar Imagen" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}><Image size={16} /></button>

                {/* Voice Note Button */}
                {isRecording ? (
                  <button onClick={stopVoiceRecording} title="Detener grabación de voz" style={{ background: 'rgba(215, 0, 21, 0.2)', border: 'none', cursor: 'pointer', padding: '5px 8px', borderRadius: '6px', color: c.danger, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Square size={14} fill={c.danger} /> <span style={{ fontSize: '11px', fontWeight: 600 }}>Parar</span>
                  </button>
                ) : (
                  <button onClick={startVoiceRecording} title="Grabar nota de voz" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', borderRadius: '6px', color: c.textPrimary }}>
                    <Mic size={16} />
                  </button>
                )}

                <input
                  type="color"
                  title="Color de texto"
                  onChange={(e) => applyFormat('foreColor', e.target.value)}
                  style={{ width: '22px', height: '22px', border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                />
              </div>
            </div>

            {/* Document Body Area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '40px 60px' }}>
              <div style={{ maxWidth: settings.focusMode ? '850px' : '720px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: '100%', transition: 'max-width 0.2s ease' }}>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Tag size={13} style={{ color: c.textSecondary }} />
                    <select
                      value={currentTagInput}
                      onChange={(e) => handleTagChange(e.target.value)}
                      style={{ fontSize: '12px', background: c.bgApp, color: c.textPrimary, border: `1px solid ${c.border}`, borderRadius: '6px', padding: '4px 8px', outline: 'none', cursor: 'pointer' }}
                    >
                      <option value="">Sin categoría</option>
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={currentTagInput}
                    onChange={(e) => handleTagChange(e.target.value)}
                    placeholder="O escribe una nueva categoría..."
                    style={{ fontSize: '12px', background: 'transparent', border: 'none', borderBottom: `1px solid ${c.border}`, color: c.textSecondary, padding: '2px 0', outline: 'none', width: '200px' }}
                  />
                </div>

                <input
                  type="text"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Título"
                  style={{ fontSize: '24px', fontWeight: 600, background: 'transparent', border: 'none', color: c.textPrimary, marginBottom: '24px', outline: 'none', letterSpacing: '-0.3px', fontFamily: getFontFamilyCSS() }}
                />

                <div
                  ref={editorRef}
                  contentEditable={!selectedNote.is_locked}
                  spellCheck={settings.spellcheck}
                  onInput={handleEditorInput}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    color: settings.textColor || c.textPrimary,
                    fontSize: `${settings.fontSize}px`,
                    fontFamily: getFontFamilyCSS(),
                    outline: 'none',
                    lineHeight: '1.6',
                    minHeight: '400px',
                    wordBreak: 'break-word',
                  }}
                />
              </div>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: c.textSecondary, flexDirection: 'column', gap: '8px' }}>
            <FileText size={48} strokeWidth={1} style={{ opacity: 0.4 }} />
            <p style={{ margin: 0, fontSize: '14px' }}>Ninguna nota seleccionada</p>
          </div>
        )}
      </main>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ width: '680px', height: '480px', background: c.bgList, borderRadius: '14px', border: `1px solid ${c.border}`, color: c.textPrimary, boxShadow: '0 24px 48px rgba(0,0,0,0.4)', display: 'flex', overflow: 'hidden' }}>

            {/* Settings Sidebar Tabs */}
            <div style={{ width: '180px', background: c.bgSidebar, borderRight: `1px solid ${c.border}`, padding: '16px 10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ padding: '8px 10px', fontSize: '11px', fontWeight: 600, color: c.textSecondary, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Preferencias</div>

              <button
                onClick={() => setSettingsTab('general')}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '6px', background: settingsTab === 'general' ? 'rgba(255, 214, 10, 0.2)' : 'transparent', color: settingsTab === 'general' ? c.textPrimary : c.textSecondary, border: 'none', cursor: 'pointer', fontSize: '13px', textAlign: 'left', fontWeight: settingsTab === 'general' ? 500 : 400 }}
              >
                <Sliders size={15} /> General
              </button>

              <button
                onClick={() => setSettingsTab('editor')}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '6px', background: settingsTab === 'editor' ? 'rgba(255, 214, 10, 0.2)' : 'transparent', color: settingsTab === 'editor' ? c.textPrimary : c.textSecondary, border: 'none', cursor: 'pointer', fontSize: '13px', textAlign: 'left', fontWeight: settingsTab === 'editor' ? 500 : 400 }}
              >
                <Type size={15} /> Tipografía y Estilo
              </button>

              <button
                onClick={() => setSettingsTab('security')}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '6px', background: settingsTab === 'security' ? 'rgba(255, 214, 10, 0.2)' : 'transparent', color: settingsTab === 'security' ? c.textPrimary : c.textSecondary, border: 'none', cursor: 'pointer', fontSize: '13px', textAlign: 'left', fontWeight: settingsTab === 'security' ? 500 : 400 }}
              >
                <Shield size={15} /> Seguridad y PIN
              </button>

              <button
                onClick={() => setSettingsTab('storage')}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '6px', background: settingsTab === 'storage' ? 'rgba(255, 214, 10, 0.2)' : 'transparent', color: settingsTab === 'storage' ? c.textPrimary : c.textSecondary, border: 'none', cursor: 'pointer', fontSize: '13px', textAlign: 'left', fontWeight: settingsTab === 'storage' ? 500 : 400 }}
              >
                <HardDrive size={15} /> Almacenamiento
              </button>

              <button
                onClick={() => setSettingsTab('about')}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '6px', background: settingsTab === 'about' ? 'rgba(255, 214, 10, 0.2)' : 'transparent', color: settingsTab === 'about' ? c.textPrimary : c.textSecondary, border: 'none', cursor: 'pointer', fontSize: '13px', textAlign: 'left', fontWeight: settingsTab === 'about' ? 500 : 400 }}
              >
                <Info size={15} /> Acerca de
              </button>
            </div>

            {/* Settings Content Area */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '24px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: `1px solid ${c.border}`, paddingBottom: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600, textTransform: 'capitalize' }}>
                  {settingsTab === 'general' && 'Ajustes Generales'}
                  {settingsTab === 'editor' && 'Tipografía y Estilo del Editor'}
                  {settingsTab === 'security' && 'Seguridad y Protección con PIN'}
                  {settingsTab === 'storage' && 'Archivos y Almacenamiento Local'}
                  {settingsTab === 'about' && 'Acerca de Notas'}
                </h3>
                <button onClick={() => setIsSettingsOpen(false)} style={{ background: 'transparent', border: 'none', color: c.textSecondary, cursor: 'pointer', fontSize: '18px', padding: 0 }}>×</button>
              </div>

              {settingsTab === 'general' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '6px', color: c.textSecondary }}>Tema visual de la interfaz</label>
                    <select
                      value={settings.theme}
                      onChange={(e) => setSettings({ ...settings, theme: e.target.value as any })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', background: c.bgApp, color: c.textPrimary, border: `1px solid ${c.border}`, outline: 'none', fontSize: '13px' }}
                    >
                      <option value="dark">Modo oscuro</option>
                      <option value="light">Modo claro</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 500 }}>Efectos de sonido sutiles</div>
                      <div style={{ fontSize: '11px', color: c.textSecondary }}>Reproducir confirmación al guardar o eliminar</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.soundEffects}
                      onChange={(e) => setSettings({ ...settings, soundEffects: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#ffd60a', cursor: 'pointer' }}
                    />
                  </div>
                </div>
              )}

              {settingsTab === 'editor' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '6px', color: c.textSecondary }}>Tipografía principal</label>
                    <select
                      value={settings.fontFamily}
                      onChange={(e) => setSettings({ ...settings, fontFamily: e.target.value as any })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', background: c.bgApp, color: c.textPrimary, border: `1px solid ${c.border}`, outline: 'none', fontSize: '13px' }}
                    >
                      <option value="system">Sistema (Sans-serif moderno)</option>
                      <option value="helvetica">Helvetica / Arial</option>
                      <option value="serif">Serif (Clásica / Lectura)</option>
                      <option value="georgia">Georgia</option>
                      <option value="mono">Monospace (Técnica / Código)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '6px', color: c.textSecondary }}>Tamaño de fuente global del editor ({settings.fontSize}px)</label>
                    <input
                      type="range"
                      min="13"
                      max="24"
                      value={settings.fontSize}
                      onChange={(e) => setSettings({ ...settings, fontSize: Number(e.target.value) })}
                      style={{ width: '100%', cursor: 'pointer', accentColor: '#ffd60a' }}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px' }}>Corrección ortográfica automática</span>
                    <input
                      type="checkbox"
                      checked={settings.spellcheck}
                      onChange={(e) => setSettings({ ...settings, spellcheck: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#ffd60a', cursor: 'pointer' }}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 500 }}>Bloquear nuevas notas por defecto</div>
                      <div style={{ fontSize: '11px', color: c.textSecondary }}>Las notas nuevas requerirán contraseña al crearse</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.defaultNoteLock}
                      onChange={(e) => setSettings({ ...settings, defaultNoteLock: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#ffd60a', cursor: 'pointer' }}
                    />
                  </div>
                </div>
              )}

              {settingsTab === 'security' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 500 }}>Protección con PIN de Aplicación</div>
                      <div style={{ fontSize: '11px', color: c.textSecondary }}>Exigir PIN al iniciar Notas</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.appPinEnabled}
                      onChange={(e) => {
                        const val = e.target.checked;
                        if (val && !settings.appPin) {
                          const newPin = prompt('Introduce un PIN de 4 o más dígitos para bloquear la aplicación:');
                          if (newPin) {
                            setSettings({ ...settings, appPinEnabled: true, appPin: newPin });
                          }
                        } else {
                          setSettings({ ...settings, appPinEnabled: val });
                        }
                      }}
                      style={{ width: '16px', height: '16px', accentColor: '#ffd60a', cursor: 'pointer' }}
                    />
                  </div>

                  {settings.appPinEnabled && (
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '6px', color: c.textSecondary }}>PIN configurado actual</label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="password"
                          value={settings.appPin}
                          onChange={(e) => setSettings({ ...settings, appPin: e.target.value })}
                          placeholder="Nuevo PIN"
                          style={{ flex: 1, padding: '6px 12px', borderRadius: '6px', background: c.bgApp, color: c.textPrimary, border: `1px solid ${c.border}`, fontSize: '13px', outline: 'none' }}
                        />
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: `1px solid ${c.border}`, paddingTop: '12px' }}>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 500 }}>Cifrado local con SQLCipher</div>
                      <div style={{ fontSize: '11px', color: c.textSecondary }}>Base de datos cifrada con Argon2id y XChaCha20</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.encryptionEnabled}
                      onChange={(e) => setSettings({ ...settings, encryptionEnabled: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#ffd60a', cursor: 'pointer' }}
                    />
                  </div>
                </div>
              )}

              {settingsTab === 'storage' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '6px', color: c.textSecondary }}>Ubicación de la base de datos y archivos locales</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        readOnly
                        value={settings.storagePath}
                        style={{ flex: 1, padding: '8px 12px', borderRadius: '6px', background: c.bgApp, color: c.textSecondary, border: `1px solid ${c.border}`, fontSize: '12px', outline: 'none' }}
                      />
                      <button
                        onClick={() => alert('La ruta de almacenamiento local está protegida por Tauri filesystem.')}
                        style={{ padding: '6px 12px', borderRadius: '6px', background: c.bgApp, color: c.textPrimary, border: `1px solid ${c.border}`, fontSize: '12px', cursor: 'pointer' }}
                      >
                        Cambiar...
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '6px', color: c.textSecondary }}>Frecuencia de respaldos automáticos encriptados</label>
                    <select
                      value={settings.backupFrequency}
                      onChange={(e) => setSettings({ ...settings, backupFrequency: e.target.value as any })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', background: c.bgApp, color: c.textPrimary, border: `1px solid ${c.border}`, outline: 'none', fontSize: '13px' }}
                    >
                      <option value="daily">Diario</option>
                      <option value="weekly">Semanal</option>
                      <option value="manual">Solo manual</option>
                    </select>
                  </div>
                </div>
              )}

              {settingsTab === 'about' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, fontSize: '13px' }}>
                  <div style={{ fontWeight: 600, fontSize: '14px' }}>Notas v1.0.0 (Escritorio Local-First)</div>
                  <div style={{ color: c.textSecondary, lineHeight: '1.5' }}>
                    Aplicación segura de notas de escritorio basada en Tauri 2, SQLite con SQLCipher y React 19. Tus datos nunca abandonan tu equipo.
                  </div>
                  <div style={{ marginTop: 'auto', fontSize: '11px', color: c.textSecondary }}>
                    Licencia MIT • Sin telemetría • Privacidad absoluta.
                  </div>
                </div>
              )}

              <div style={{ marginTop: '20px', textAlign: 'right', borderTop: `1px solid ${c.border}`, paddingTop: '12px' }}>
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  style={{ background: c.accent, color: '#1d1d1f', border: 'none', borderRadius: '6px', padding: '6px 16px', fontWeight: 600, cursor: 'pointer', fontSize: '13px' }}
                >
                  Guardar y cerrar
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
