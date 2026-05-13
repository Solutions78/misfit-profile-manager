import React, { useState, useEffect, useCallback, useRef } from 'react';

const SECTION_RE = /^### (.+)$/;

function parseZshrc(content) {
  const lines = content.split('\n');
  const sections = [];
  let current = null;

  for (const line of lines) {
    const m = line.match(SECTION_RE);
    if (m) {
      if (current) sections.push(current);
      current = { title: m[1], entries: [] };
    } else if (current) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        current.entries.push(parseLine(trimmed));
      }
    }
  }
  if (current) sections.push(current);
  return sections;
}

function parseLine(line) {
  // zsh: alias foo='bar baz'
  const aliasMatch = line.match(/^alias\s+([^=]+)='(.*)'$/);
  if (aliasMatch) return { type: 'alias', key: aliasMatch[1], value: aliasMatch[2], raw: line };

  // zsh: alias foo="bar baz"
  const aliasMatchDQ = line.match(/^alias\s+([^=]+)="(.*)"$/);
  if (aliasMatchDQ) return { type: 'alias', key: aliasMatchDQ[1], value: aliasMatchDQ[2], raw: line };

  // PowerShell: Set-Alias -Name foo -Value bar
  const psAliasMatch = line.match(/^Set-Alias\s+-Name\s+(\S+)\s+-Value\s+(.+)$/i);
  if (psAliasMatch) return { type: 'alias', key: psAliasMatch[1], value: psAliasMatch[2].trim(), raw: line };

  // PowerShell: function foo { ... }
  const psFnMatch = line.match(/^function\s+(\S+)\s*\{(.+)\}$/);
  if (psFnMatch) return { type: 'alias', key: psFnMatch[1], value: psFnMatch[2].trim(), raw: line };

  // zsh: export VAR=value
  const exportMatch = line.match(/^export\s+([^=]+)=(.*)$/);
  if (exportMatch) return { type: 'export', key: exportMatch[1], value: exportMatch[2].replace(/^["']|["']$/g, ''), raw: line };

  // PowerShell: $env:VAR = 'value'
  const psEnvMatch = line.match(/^\$env:([^=\s]+)\s*=\s*['"]?(.+?)['"]?$/);
  if (psEnvMatch) return { type: 'export', key: psEnvMatch[1], value: psEnvMatch[2], raw: line };

  // zsh: setopt ...
  if (line.startsWith('setopt')) return { type: 'setopt', key: null, value: line.replace('setopt ', ''), raw: line };

  // zsh/bash: function definition opener
  if (line.endsWith('{') || line.endsWith('(')) return { type: 'function', key: line, value: null, raw: line };

  return { type: 'raw', key: null, value: null, raw: line };
}

function DeleteButton({ onClick }) {
  return (
    <button className="btn-delete" onClick={onClick} title="Delete entry">
      <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
        <path d="M2 3.5h9M5 3.5V2.5a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 .5.5v1M3 3.5l.6 7a.5.5 0 0 0 .5.5h4.8a.5.5 0 0 0 .5-.5l.6-7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
  );
}

function EntryRow({ entry, onDelete, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [editKey, setEditKey] = useState('');
  const [editVal, setEditVal] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const keyRef = useRef(null);

  const badge = (label, color) => (
    <span className={`badge badge-${color}`}>{label}</span>
  );

  const startEdit = () => {
    setEditKey(entry.key);
    setEditVal(entry.value);
    setSaveError('');
    setEditing(true);
    // Focus the key input on next tick
    setTimeout(() => keyRef.current?.focus(), 0);
  };

  const cancelEdit = () => { setEditing(false); setSaveError(''); };

  const commitEdit = async () => {
    const k = editKey.trim();
    const v = editVal.trim();
    if (!k) return setSaveError('Shortcut cannot be empty.');
    if (!v) return setSaveError('Command cannot be empty.');
    if (!/^[a-zA-Z0-9_.=-]+$/.test(k)) return setSaveError('Invalid shortcut characters.');
    const newRaw = `alias ${k}='${v}'`;
    if (newRaw === entry.raw) { cancelEdit(); return; }
    setSaving(true);
    setSaveError('');
    const result = await window.zshrcAPI.editEntry({ oldRaw: entry.raw, newRaw });
    setSaving(false);
    if (!result.ok) { setSaveError(result.error); return; }
    setEditing(false);
    onSaved(result.content);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') commitEdit();
    if (e.key === 'Escape') cancelEdit();
  };

  if (entry.type === 'alias') {
    if (editing) {
      return (
        <>
          <tr className="entry-row entry-row-editing">
            <td className="entry-type">{badge('alias', 'purple')}</td>
            <td className="entry-key">
              <input
                ref={keyRef}
                className="inline-input"
                value={editKey}
                onChange={e => setEditKey(e.target.value)}
                onKeyDown={handleKeyDown}
                spellCheck={false}
              />
            </td>
            <td className="entry-value">
              <input
                className="inline-input"
                value={editVal}
                onChange={e => setEditVal(e.target.value)}
                onKeyDown={handleKeyDown}
                spellCheck={false}
              />
            </td>
            <td className="entry-actions entry-edit-actions">
              <button className="btn-save-inline" onClick={commitEdit} disabled={saving} title="Save (Enter)">
                {saving ? '…' : '✓'}
              </button>
              <button className="btn-cancel-inline" onClick={cancelEdit} title="Cancel (Esc)">✕</button>
            </td>
          </tr>
          {saveError && (
            <tr className="entry-row-error-row">
              <td colSpan={4}><span className="inline-error">{saveError}</span></td>
            </tr>
          )}
        </>
      );
    }
    return (
      <tr className="entry-row entry-row-editable" onDoubleClick={startEdit} title="Double-click to edit">
        <td className="entry-type">{badge('alias', 'purple')}</td>
        <td className="entry-key"><code>{entry.key}</code></td>
        <td className="entry-value"><code>{entry.value}</code></td>
        <td className="entry-actions">
          <button className="btn-edit" onClick={startEdit} title="Edit">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M8.5 1.5a1.414 1.414 0 0 1 2 2L4 10H2v-2L8.5 1.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
            </svg>
          </button>
          <DeleteButton onClick={() => onDelete(entry)} />
        </td>
      </tr>
    );
  }

  if (entry.type === 'export') {
    return (
      <tr className="entry-row">
        <td className="entry-type">{badge('export', 'blue')}</td>
        <td className="entry-key"><code>{entry.key}</code></td>
        <td className="entry-value"><code>{entry.value}</code></td>
        <td className="entry-actions" />
      </tr>
    );
  }
  if (entry.type === 'setopt') {
    return (
      <tr className="entry-row">
        <td className="entry-type">{badge('setopt', 'teal')}</td>
        <td className="entry-key" colSpan={2}><code>{entry.value}</code></td>
        <td className="entry-actions" />
      </tr>
    );
  }
  if (entry.type === 'function') {
    return (
      <tr className="entry-row">
        <td className="entry-type">{badge('fn', 'orange')}</td>
        <td className="entry-key" colSpan={2}><code>{entry.key}</code></td>
        <td className="entry-actions" />
      </tr>
    );
  }
  return (
    <tr className="entry-row">
      <td className="entry-type">{badge('raw', 'gray')}</td>
      <td className="entry-key" colSpan={2}><code>{entry.raw}</code></td>
      <td className="entry-actions" />
    </tr>
  );
}

function TabLabel({ title, isActive, onClick, onRename }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);

  const startRename = (e) => {
    e.stopPropagation();
    setDraft(title);
    setEditing(true);
    setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 0);
  };

  const commit = async () => {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === title) { setEditing(false); return; }
    setEditing(false);
    await onRename(title, trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    if (e.key === 'Escape') setEditing(false);
    e.stopPropagation();
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="tab-rename-input"
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={commit}
        onClick={e => e.stopPropagation()}
      />
    );
  }

  return (
    <span onDoubleClick={startRename} title="Double-click to rename">
      {title}
    </span>
  );
}

function AddSectionModal({ onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) return setError('Section name is required.');
    setSaving(true);
    setError('');
    const result = await window.zshrcAPI.addSection(title.trim());
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSave(result.content);
  };

  const handleKey = (e) => { if (e.key === 'Enter') handleSave(); };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add New Section</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <label>
            Section name
            <input
              autoFocus
              type="text"
              placeholder="e.g. Docker Shortcuts"
              value={title}
              onChange={e => setTitle(e.target.value)}
              onKeyDown={handleKey}
            />
          </label>
          {title.trim() && (
            <div className="preview">
              <span className="preview-label">Preview</span>
              <code>### {title.trim()}</code>
            </div>
          )}
          {error && <div className="modal-error">{error}</div>}
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Add Section'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmModal({ entry, onCancel, onConfirm }) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Delete Entry</h2>
          <button className="modal-close" onClick={onCancel}>✕</button>
        </div>
        <div className="modal-body">
          <p className="confirm-msg">Remove this alias from <code>~/.zshrc</code>?</p>
          <div className="preview">
            <code>{entry.raw}</code>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn-danger" onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </div>
  );
}

function AddAliasModal({ sections, onClose, onSave }) {
  const [shortcut, setShortcut] = useState('');
  const [command, setCommand] = useState('');
  const [section, setSection] = useState(sections[0]?.title ?? 'Common Aliases');
  const [newSection, setNewSection] = useState('');
  const [useNew, setUseNew] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const targetSection = useNew ? newSection.trim() : section;

  const handleSave = async () => {
    if (!shortcut.trim()) return setError('Shortcut text is required.');
    if (!command.trim()) return setError('Command is required.');
    if (!targetSection) return setError('Section is required.');
    if (!/^[a-zA-Z0-9_.\-]+$/.test(shortcut.trim())) {
      return setError('Shortcut can only contain letters, numbers, underscores, hyphens, or dots.');
    }
    setSaving(true);
    setError('');
    const result = await window.zshrcAPI.addAlias({
      section: targetSection,
      shortcut: shortcut.trim(),
      command: command.trim(),
    });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSave(result.content);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add New Alias</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <label>
            Shortcut text
            <input
              autoFocus
              type="text"
              placeholder="e.g. myproject"
              value={shortcut}
              onChange={e => setShortcut(e.target.value)}
            />
          </label>

          <label>
            Command
            <input
              type="text"
              placeholder="e.g. cd ~/Projects/myproject"
              value={command}
              onChange={e => setCommand(e.target.value)}
            />
          </label>

          <label>
            Section
            <div className="section-picker">
              <select
                disabled={useNew}
                value={section}
                onChange={e => setSection(e.target.value)}
              >
                {sections.map(s => (
                  <option key={s.title} value={s.title}>{s.title}</option>
                ))}
              </select>
              <label className="new-section-toggle">
                <input
                  type="checkbox"
                  checked={useNew}
                  onChange={e => setUseNew(e.target.checked)}
                />
                New section
              </label>
            </div>
            {useNew && (
              <input
                type="text"
                placeholder="New section name"
                value={newSection}
                onChange={e => setNewSection(e.target.value)}
                className="new-section-input"
              />
            )}
          </label>

          {shortcut && command && (
            <div className="preview">
              <span className="preview-label">Preview</span>
              <code>alias {shortcut.trim()}='{command.trim()}'</code>
            </div>
          )}

          {error && <div className="modal-error">{error}</div>}
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Add Alias'}
          </button>
        </div>
      </div>
    </div>
  );
}

// SVG icons for the toggle button
function IconScroll() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
      <rect x="1" y="4" width="13" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M4 10.5h7M11.5 7.5l1.5 1.5-1.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function IconWrap() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
      <rect x="1" y="2" width="5.5" height="4" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <rect x="8.5" y="2" width="5.5" height="4" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <rect x="1" y="9" width="5.5" height="4" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <rect x="8.5" y="9" width="5.5" height="4" rx="1" stroke="currentColor" strokeWidth="1.2"/>
    </svg>
  );
}

export default function App() {
  const [sections, setSections] = useState([]);
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showAddAlias, setShowAddAlias] = useState(false);
  const [showAddSection, setShowAddSection] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [profilePath, setProfilePath] = useState('');
  const [error, setError] = useState('');
  const [tabMode, setTabMode] = useState(
    () => localStorage.getItem('tabMode') || 'scroll'
  );
  const tabsRef = useRef(null);
  const activeTabRef = useRef(null);

  const loadZshrc = useCallback(async () => {
    setLoading(true);
    const result = await window.zshrcAPI.read();
    if (!result.ok) {
      setError(result.error);
    } else {
      const parsed = parseZshrc(result.content);
      setSections(parsed);
      setActiveTab(prev => Math.min(prev, Math.max(0, parsed.length - 1)));
      if (result.profilePath) setProfilePath(result.profilePath);
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadZshrc(); }, [loadZshrc]);

  // Scroll active tab into view in scroll mode
  useEffect(() => {
    if (tabMode === 'scroll' && activeTabRef.current) {
      activeTabRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [activeTab, tabMode]);

  const toggleTabMode = () => {
    setTabMode(prev => {
      const next = prev === 'scroll' ? 'wrap' : 'scroll';
      localStorage.setItem('tabMode', next);
      return next;
    });
  };

  const applyContent = useCallback((newContent, keepTab = true) => {
    const parsed = parseZshrc(newContent);
    setSections(parsed);
    if (keepTab) {
      setActiveTab(prev => Math.min(prev, Math.max(0, parsed.length - 1)));
    } else {
      setActiveTab(parsed.length - 1);
    }
  }, []);

  const handleAliasSaved = (newContent) => {
    applyContent(newContent);
    setShowAddAlias(false);
  };

  const handleSectionSaved = (newContent) => {
    applyContent(newContent, false); // jump to the new (last) tab
    setShowAddSection(false);
  };

  const handleDeleteConfirmed = async () => {
    const entry = confirmDelete;
    setConfirmDelete(null);
    const result = await window.zshrcAPI.deleteEntry(entry.raw);
    if (!result.ok) {
      setError(result.error);
    } else {
      applyContent(result.content);
    }
  };

  const handleEntryEdited = (newContent) => {
    applyContent(newContent);
  };

  const handleSectionRenamed = async (oldTitle, newTitle) => {
    const result = await window.zshrcAPI.renameSection({ oldTitle, newTitle });
    if (!result.ok) {
      setError(result.error);
    } else {
      applyContent(result.content);
    }
  };

  const active = sections[activeTab];

  return (
    <div className="app">
      <div className="titlebar">
        <span className="titlebar-title">
          Misfit Profile Manager
          {profilePath && <span className="titlebar-profile">{profilePath.replace(/.*[/\\]/, '~/')}</span>}
        </span>
        <div className="titlebar-actions">
          <button
            className="btn-icon-toggle"
            onClick={toggleTabMode}
            title={tabMode === 'scroll' ? 'Switch to wrap mode' : 'Switch to scroll mode'}
          >
            {tabMode === 'scroll' ? <IconWrap /> : <IconScroll />}
            <span>{tabMode === 'scroll' ? 'Wrap' : 'Scroll'}</span>
          </button>
          <button className="btn-secondary-action" onClick={() => setShowAddSection(true)}>+ Section</button>
          <button className="btn-add" onClick={() => setShowAddAlias(true)}>+ Add Alias</button>
        </div>
      </div>

      {loading && <div className="loading">Loading ~/.zshrc…</div>}
      {error && <div className="app-error">{error}</div>}

      {!loading && !error && (
        <>
          <div
            ref={tabsRef}
            className={`tabs tabs-${tabMode}`}
          >
            {sections.map((s, i) => (
              <button
                key={s.title}
                ref={i === activeTab ? activeTabRef : null}
                className={`tab ${i === activeTab ? 'tab-active' : ''}`}
                onClick={() => setActiveTab(i)}
              >
                <TabLabel
                  title={s.title}
                  isActive={i === activeTab}
                  onClick={() => setActiveTab(i)}
                  onRename={handleSectionRenamed}
                />
              </button>
            ))}
          </div>

          <div className="content">
            {active && (
              active.entries.length === 0
                ? <p className="empty">No entries in this section.</p>
                : (
                  <table className="entry-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Shortcut / Key</th>
                        <th>Command / Value</th>
                        <th className="th-actions" />
                      </tr>
                    </thead>
                    <tbody>
                      {active.entries.map((e, i) => (
                        <EntryRow key={i} entry={e} onDelete={setConfirmDelete} onSaved={handleEntryEdited} />
                      ))}
                    </tbody>
                  </table>
                )
            )}
          </div>
        </>
      )}

      {showAddAlias && (
        <AddAliasModal
          sections={sections}
          onClose={() => setShowAddAlias(false)}
          onSave={handleAliasSaved}
        />
      )}

      {showAddSection && (
        <AddSectionModal
          onClose={() => setShowAddSection(false)}
          onSave={handleSectionSaved}
        />
      )}

      {confirmDelete && (
        <ConfirmModal
          entry={confirmDelete}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={handleDeleteConfirmed}
        />
      )}
    </div>
  );
}
