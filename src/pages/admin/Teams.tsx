import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { Plus, Trash2, Users, User, Lightbulb, Pencil, Check, X, Upload, QrCode, CheckCircle2, Download, Settings } from 'lucide-react';
import { Team } from '../../types';
import { PageHeader } from '../../components/PageHeader';
import { QRCodeCanvas } from 'qrcode.react';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';

export default function AdminTeams() {
  const { 
    teams, addTeam, addTeamsBulk, updateTeam, removeTeam, approveTeam, currentEventId,
    events, updateEventCustomFields
  } = useStore();
  
  const currentEvent = events[currentEventId];

  const [newTeamName, setNewTeamName] = useState('');
  const [newLeaderName, setNewLeaderName] = useState('');
  const [newIdea, setNewIdea] = useState('');
  const [newCustomFields, setNewCustomFields] = useState<{key: string, value: string}[]>([]);

  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    itemName: string;
    action: () => void;
  }>({ isOpen: false, itemName: '', action: () => {} });

  useEffect(() => {
    if (currentEvent?.teamCustomFields) {
      // Only initialize if it's empty, so we don't overwrite user input
      setNewCustomFields(prev => {
        if (prev.length === 0) {
          return currentEvent.teamCustomFields!.map(f => ({ key: f.label, value: '' }));
        }
        return prev;
      });
    }
  }, [currentEvent?.teamCustomFields]);

  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'pending' | 'custom_fields'>('active');
  const [csvData, setCsvData] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editTeamName, setEditTeamName] = useState('');
  const [editLeaderName, setEditLeaderName] = useState('');
  const [editIdea, setEditIdea] = useState('');
  const [editCustomFields, setEditCustomFields] = useState<{key: string, value: string}[]>([]);

  const [newCustomFieldLabel, setNewCustomFieldLabel] = useState('');
  const [newCustomFieldRequired, setNewCustomFieldRequired] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [baseUrl, setBaseUrl] = useState(window.location.origin);

  const activeTeams = teams.filter(t => t.status !== 'pending' && 
    (t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
     t.leaderName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
     t.idea?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );
  const pendingTeams = teams.filter(t => t.status === 'pending' && 
    (t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
     t.leaderName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
     t.idea?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  const registrationUrl = `${baseUrl}/register/${currentEventId}`;

  const downloadQRCode = () => {
    const canvas = document.getElementById('qr-code-canvas') as HTMLCanvasElement;
    if (canvas) {
      const pngUrl = canvas.toDataURL('image/png').replace('image/png', 'image/octet-stream');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngUrl;
      downloadLink.download = 'team-registration-qr.png';
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    }
  };

  const downloadCSV = () => {
    const customFieldKeys = currentEvent?.teamCustomFields?.map(f => f.label) || [];
    const headers = ['Team Name', 'Leader Name', 'Idea', ...customFieldKeys, 'Status'];
    
    const rows = teams.map(team => {
      const row = [
        team.name,
        team.leaderName || '',
        team.idea || '',
        ...customFieldKeys.map(key => team.customFields?.[key] || ''),
        team.status
      ];
      return row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',');
    });
    
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `teams-${currentEvent?.name || 'export'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAddCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCustomFieldLabel.trim()) {
      const newField = {
        id: Math.random().toString(36).substring(2, 9),
        label: newCustomFieldLabel.trim(),
        required: newCustomFieldRequired
      };
      const currentFields = currentEvent?.teamCustomFields || [];
      updateEventCustomFields(currentEventId, [...currentFields, newField]);
      setNewCustomFieldLabel('');
      setNewCustomFieldRequired(false);
    }
  };

  const handleRemoveCustomField = (id: string) => {
    const currentFields = currentEvent?.teamCustomFields || [];
    updateEventCustomFields(currentEventId, currentFields.filter(f => f.id !== id));
  };

  const handleDeleteCustomField = (id: string, label: string) => {
    setDeleteModalState({
      isOpen: true,
      itemName: label,
      action: () => {
        handleRemoveCustomField(id);
        setDeleteModalState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleDeleteTeam = (teamId: string, teamName: string) => {
    setDeleteModalState({
      isOpen: true,
      itemName: teamName,
      action: () => {
        removeTeam(teamId);
        setDeleteModalState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleRejectTeam = (teamId: string, teamName: string) => {
    setDeleteModalState({
      isOpen: true,
      itemName: teamName,
      action: () => {
        removeTeam(teamId);
        setDeleteModalState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleAddTeam = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (newTeamName.trim()) {
      const customFieldsObj = newCustomFields.reduce((acc, field) => {
        if (field.key.trim() && field.value.trim()) {
          acc[field.key.trim()] = field.value.trim();
        }
        return acc;
      }, {} as Record<string, string>);

      // Auto-add new custom fields to event config
      const existingFields = currentEvent?.teamCustomFields || [];
      const newFieldsToAdd = newCustomFields
        .filter(f => f.key.trim())
        .filter(f => !existingFields.some(ef => ef.label.toLowerCase() === f.key.trim().toLowerCase()))
        .map(f => ({
          id: Math.random().toString(36).substring(2, 9),
          label: f.key.trim(),
          required: false
        }));

      if (newFieldsToAdd.length > 0) {
        await updateEventCustomFields(currentEventId, [...existingFields, ...newFieldsToAdd]);
      }

      addTeam(
        newTeamName.trim(), 
        newLeaderName.trim(), 
        newIdea.trim(),
        customFieldsObj
      );
      setNewTeamName('');
      setNewLeaderName('');
      setNewIdea('');
      
      // Reset to event custom fields
      if (currentEvent?.teamCustomFields) {
        setNewCustomFields(currentEvent.teamCustomFields.map(f => ({ key: f.label, value: '' })));
      } else {
        setNewCustomFields([]);
      }
    }
  };

  const startEditTeam = (team: Team) => {
    setEditingTeamId(team.id);
    setEditTeamName(team.name);
    setEditLeaderName(team.leaderName || '');
    setEditIdea(team.idea || '');
    
    const fieldsArray = team.customFields 
      ? Object.entries(team.customFields).map(([key, value]) => ({ key, value }))
      : [];
    setEditCustomFields(fieldsArray);
  };

  const handleSaveTeam = (id: string) => {
    if (editTeamName.trim()) {
      const customFieldsObj = editCustomFields.reduce((acc, field) => {
        if (field.key.trim() && field.value.trim()) {
          acc[field.key.trim()] = field.value.trim();
        }
        return acc;
      }, {} as Record<string, string>);

      updateTeam(
        id, 
        editTeamName.trim(), 
        editLeaderName.trim() || undefined, 
        editIdea.trim() || undefined,
        customFieldsObj
      );
      setEditingTeamId(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) setCsvData(text);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleBulkImport = () => {
    if (!csvData.trim()) return;
    
    // Simple CSV parser that handles quotes
    const parseCSVLine = (line: string) => {
      const result = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          result.push(current);
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current);
      return result;
    };

    const lines = csvData.split('\n').filter(line => line.trim());
    if (lines.length === 0) return;

    const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase());
    
    // Find indices for standard fields
    const nameIdx = headers.findIndex(h => h === 'team name' || h === 'name' || h === 'team');
    const leaderIdx = headers.findIndex(h => h === 'leader name' || h === 'leader');
    const ideaIdx = headers.findIndex(h => h === 'idea' || h === 'project idea');
    
    // Find indices for custom fields
    const customFieldIndices: { [key: string]: number } = {};
    currentEvent?.teamCustomFields?.forEach(field => {
      const idx = headers.findIndex(h => h === field.label.toLowerCase());
      if (idx !== -1) {
        customFieldIndices[field.label] = idx;
      }
    });

    // If no headers match, assume format: Team Name, Leader Name, Idea, ...customFields
    const hasHeaders = nameIdx !== -1 || leaderIdx !== -1 || ideaIdx !== -1;
    const startIndex = hasHeaders ? 1 : 0;

    const teamsToAdd = [];
    for (let i = startIndex; i < lines.length; i++) {
      const parts = parseCSVLine(lines[i]);
      if (parts.length === 0 || !parts[0].trim()) continue;

      let name = '';
      let leaderName = '';
      let idea = '';
      const customFields: Record<string, string> = {};

      if (hasHeaders) {
        name = nameIdx !== -1 ? parts[nameIdx]?.trim() || '' : '';
        leaderName = leaderIdx !== -1 ? parts[leaderIdx]?.trim() || '' : '';
        idea = ideaIdx !== -1 ? parts[ideaIdx]?.trim() || '' : '';
        
        Object.entries(customFieldIndices).forEach(([label, idx]) => {
          if (parts[idx]) {
            customFields[label] = parts[idx].trim();
          }
        });
      } else {
        // Fallback to positional
        name = parts[0]?.trim() || '';
        leaderName = parts[1]?.trim() || '';
        idea = parts[2]?.trim() || '';
        
        // Try to map remaining columns to custom fields in order
        const customFieldKeys = currentEvent?.teamCustomFields?.map(f => f.label) || [];
        for (let j = 0; j < customFieldKeys.length; j++) {
          if (parts[3 + j]) {
            customFields[customFieldKeys[j]] = parts[3 + j].trim();
          }
        }
      }

      if (name) {
        teamsToAdd.push({
          name,
          leaderName,
          idea,
          customFields: Object.keys(customFields).length > 0 ? customFields : undefined
        });
      }
    }

    if (teamsToAdd.length > 0) {
      addTeamsBulk(teamsToAdd);
      setCsvData('');
      setIsBulkImportOpen(false);
    }
  };

  return (
    <div className="space-y-6 relative">
      <PageHeader 
        title="Manage Teams" 
        description="Add, edit or remove participating teams for this event"
      />

      {isQrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-xl max-w-sm w-full p-6 border border-neutral-200 dark:border-neutral-800 flex flex-col items-center text-center">
            <div className="w-full flex justify-end mb-2">
              <button onClick={() => setIsQrModalOpen(false)} className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="text-xl font-bold text-neutral-900 dark:text-white mb-2">Team Registration</h3>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">Scan this QR code to register a new team</p>
            
            <div className="bg-white p-4 rounded-xl shadow-sm border border-neutral-100 mb-4 inline-block">
              <QRCodeCanvas id="qr-code-canvas" value={registrationUrl} size={200} />
            </div>
            
            <button 
              onClick={downloadQRCode}
              className="mb-6 flex items-center gap-2 px-4 py-2 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-lg text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Download QR Code
            </button>
            
            <div className="w-full text-left mb-4">
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">Base URL (Edit for local testing)</label>
              <input 
                type="text" 
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 outline-none dark:text-white"
                placeholder="http://192.168.1.x:3000"
              />
            </div>
            
            <div className="w-full">
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2 uppercase tracking-wider">Or share this link:</p>
              <div className="flex items-center gap-2 bg-neutral-100 dark:bg-neutral-800 p-2 rounded-lg">
                <input 
                  type="text" 
                  readOnly 
                  value={registrationUrl} 
                  className="bg-transparent border-none text-sm text-neutral-700 dark:text-neutral-300 w-full focus:ring-0 outline-none"
                />
                <button 
                  onClick={() => navigator.clipboard.writeText(registrationUrl)}
                  className="text-xs bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-300 px-2 py-1 rounded transition-colors"
                >
                  Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-px">
        <button
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'active'
              ? 'border-teal-500 text-teal-600 dark:text-teal-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-300'
          }`}
        >
          Active Teams ({activeTeams.length})
        </button>
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'pending'
              ? 'border-teal-500 text-teal-600 dark:text-teal-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-300'
          }`}
        >
          Pending Approval
          {pendingTeams.length > 0 && (
            <span className="bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 py-0.5 px-2 rounded-full text-xs">
              {pendingTeams.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('custom_fields')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'custom_fields'
              ? 'border-teal-500 text-teal-600 dark:text-teal-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-300'
          }`}
        >
          Custom Fields
        </button>
      </div>

      <div className="bg-white dark:bg-[#111111] rounded-2xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
        {activeTab === 'active' && (
          <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
                Add New Team
              </h3>
              <div className="flex items-center gap-2">
                <button 
                  onClick={downloadCSV}
                  className="text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 px-3 py-1.5 rounded-lg shadow-sm transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Export CSV</span>
                </button>
                <button 
                  onClick={() => setIsQrModalOpen(true)}
                  className="text-sm font-medium text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 flex items-center gap-1.5 bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800/50 px-3 py-1.5 rounded-lg shadow-sm transition-colors"
                >
                  <QrCode className="w-4 h-4" />
                  <span className="hidden sm:inline">QR Code</span>
                </button>
                <button 
                  onClick={() => setIsBulkImportOpen(!isBulkImportOpen)}
                  className="text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 px-3 py-1.5 rounded-lg shadow-sm transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span className="hidden sm:inline">Bulk Import</span>
                </button>
                <button 
                  onClick={() => handleAddTeam()}
                  disabled={!newTeamName.trim()}
                  className="bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Add Team</span>
                </button>
              </div>
            </div>
          
          {isBulkImportOpen && (
            <div className="bg-white dark:bg-[#111111] p-4 rounded-xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] flex flex-col gap-3 mb-2 transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-medium text-neutral-900 dark:text-white">Import via CSV</h4>
                <button onClick={() => setIsBulkImportOpen(false)} className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Format: <code className="bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 rounded">Team Name, Leader Name, Idea</code> (one per line)</p>
              <textarea
                value={csvData}
                onChange={(e) => setCsvData(e.target.value)}
                placeholder="Team Alpha, John Doe, AI Assistant"
                className="w-full h-32 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none resize-none font-mono"
              />
              <div className="flex justify-between items-center">
                <div>
                  <input 
                    type="file" 
                    accept=".csv,.txt" 
                    onChange={handleFileUpload} 
                    ref={fileInputRef}
                    className="hidden" 
                    id="csv-upload"
                  />
                  <label htmlFor="csv-upload" className="text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 px-3 py-1.5 rounded-md transition-colors">
                    <Upload className="w-3 h-3" /> Upload CSV File
                  </label>
                </div>
                <button 
                  onClick={handleBulkImport}
                  disabled={!csvData.trim()}
                  className="bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 transition-colors"
                >
                  Import Teams
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleAddTeam} className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="Team name..."
                className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                required
              />
              <input
                type="text"
                value={newLeaderName}
                onChange={(e) => setNewLeaderName(e.target.value)}
                placeholder="Leader name (optional)"
                className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
              />
              <input
                type="text"
                value={newIdea}
                onChange={(e) => setNewIdea(e.target.value)}
                placeholder="Team idea (optional)"
                className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
              />
            </div>
            
            {newCustomFields.map((field, index) => (
              <div key={index} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={field.key}
                  onChange={(e) => {
                    const newFields = [...newCustomFields];
                    newFields[index].key = e.target.value;
                    setNewCustomFields(newFields);
                  }}
                  placeholder="Field Name (e.g. Roll Number)"
                  className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                />
                <input
                  type="text"
                  value={field.value}
                  onChange={(e) => {
                    const newFields = [...newCustomFields];
                    newFields[index].value = e.target.value;
                    setNewCustomFields(newFields);
                  }}
                  placeholder="Value"
                  className="flex-[2] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                />
                <button 
                  type="button" 
                  onClick={() => {
                    const newFields = [...newCustomFields];
                    newFields.splice(index, 1);
                    setNewCustomFields(newFields);
                  }}
                  className="text-neutral-400 hover:text-red-500 p-2 rounded-md hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
            
            <button type="submit" className="hidden">Submit</button>
          </form>
        </div>
        )}
        {activeTab === 'custom_fields' && (
          <div className="flex flex-col">
            <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex flex-col gap-4">
              <h3 className="font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-neutral-500 dark:text-neutral-400" /> 
                Team Custom Fields
              </h3>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Add custom fields (e.g., Roll Number, College Name) to the team registration form.
              </p>
              <form onSubmit={handleAddCustomField} className="flex flex-col sm:flex-row w-full gap-3">
                <input
                  type="text"
                  value={newCustomFieldLabel}
                  onChange={(e) => setNewCustomFieldLabel(e.target.value)}
                  placeholder="Field Label (e.g. Roll Number)"
                  className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                  required
                />
                <label className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newCustomFieldRequired}
                    onChange={(e) => setNewCustomFieldRequired(e.target.checked)}
                    className="rounded border-neutral-300 dark:border-neutral-700 text-teal-600 focus:ring-teal-600 bg-white dark:bg-neutral-900"
                  />
                  Required
                </label>
                <button type="submit" disabled={!newCustomFieldLabel.trim()} className="bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-4 py-2 rounded-lg text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors whitespace-nowrap">
                  <Plus className="w-4 h-4" /> Add Field
                </button>
              </form>
            </div>
            
            <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {currentEvent?.teamCustomFields?.map((field) => (
                <li key={field.id} className="p-4 sm:p-5 flex justify-between items-center hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-neutral-900 dark:text-white">{field.label}</span>
                    {field.required && (
                      <span className="text-[10px] uppercase tracking-wider font-bold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 px-2 py-0.5 rounded-full">
                        Required
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteCustomField(field.id, field.label)}
                    className="p-2 text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                    title="Remove Field"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
              {(!currentEvent?.teamCustomFields || currentEvent.teamCustomFields.length === 0) && (
                <li className="p-8 text-center text-neutral-500 dark:text-neutral-400 text-sm">
                  No custom fields added yet.
                </li>
              )}
            </ul>
          </div>
        )}
        
        {activeTab !== 'custom_fields' && (
          <>
            <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111111]">
              <input
                type="text"
                placeholder="Search teams by name, leader, or idea..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:max-w-md rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-4 py-2 text-sm focus:border-teal-500 dark:focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
              />
            </div>
            <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-250px)]">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-neutral-50 dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 text-sm text-neutral-500 dark:text-neutral-400">
                  <th className="p-4 font-medium sticky top-0 left-0 bg-neutral-50 dark:bg-neutral-900 z-20 w-12">#</th>
                  <th className="p-4 font-medium sticky top-0 left-12 bg-neutral-50 dark:bg-neutral-900 z-20 shadow-[1px_0_0_0_rgba(0,0,0,0.05)] dark:shadow-[1px_0_0_0_rgba(255,255,255,0.05)]">Team Name</th>
                  <th className="p-4 font-medium sticky top-0 bg-neutral-50 dark:bg-neutral-900 z-10">Leader Name</th>
                  <th className="p-4 font-medium sticky top-0 bg-neutral-50 dark:bg-neutral-900 z-10">Idea</th>
                  {currentEvent?.teamCustomFields?.map(field => (
                    <th key={field.id} className="p-4 font-medium sticky top-0 bg-neutral-50 dark:bg-neutral-900 z-10">{field.label}</th>
                  ))}
                  <th className="p-4 font-medium sticky top-0 right-0 bg-neutral-50 dark:bg-neutral-900 z-20 text-right shadow-[-1px_0_0_0_rgba(0,0,0,0.05)] dark:shadow-[-1px_0_0_0_rgba(255,255,255,0.05)]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {(activeTab === 'active' ? activeTeams : pendingTeams).map((team, index) => (
                  <tr key={team.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors group">
                    {editingTeamId === team.id ? (
                      <td colSpan={5 + (currentEvent?.teamCustomFields?.length || 0)} className="p-4">
                        <div className="flex flex-col w-full gap-3">
                          <div className="flex items-center gap-3">
                            <span className="text-neutral-400 dark:text-neutral-500 font-mono text-sm w-6 flex-shrink-0">{index + 1}.</span>
                            <input
                              type="text"
                              value={editTeamName}
                              onChange={(e) => setEditTeamName(e.target.value)}
                              placeholder="Team name..."
                              className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                              autoFocus
                            />
                          </div>
                          <div className="flex flex-col sm:flex-row w-full gap-3 pl-0 sm:pl-9">
                            <input
                              type="text"
                              value={editLeaderName}
                              onChange={(e) => setEditLeaderName(e.target.value)}
                              placeholder="Leader name (optional)"
                              className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                            />
                            <input
                              type="text"
                              value={editIdea}
                              onChange={(e) => setEditIdea(e.target.value)}
                              placeholder="Team idea (optional)"
                              className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                            />
                          </div>
                          
                          {editCustomFields.map((field, idx) => (
                            <div key={idx} className="flex flex-col sm:flex-row items-center gap-3 w-full pl-0 sm:pl-9">
                              <input
                                type="text"
                                value={field.key}
                                onChange={(e) => {
                                  const newFields = [...editCustomFields];
                                  newFields[idx].key = e.target.value;
                                  setEditCustomFields(newFields);
                                }}
                                placeholder="Field Name"
                                className="flex-1 w-full sm:w-auto rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                              />
                              <input
                                type="text"
                                value={field.value}
                                onChange={(e) => {
                                  const newFields = [...editCustomFields];
                                  newFields[idx].value = e.target.value;
                                  setEditCustomFields(newFields);
                                }}
                                placeholder="Value"
                                className="flex-[2] w-full sm:w-auto rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                              />
                              <button 
                                type="button" 
                                onClick={() => {
                                  const newFields = [...editCustomFields];
                                  newFields.splice(idx, 1);
                                  setEditCustomFields(newFields);
                                }}
                                className="text-neutral-400 hover:text-red-500 p-2 rounded-md hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors self-end sm:self-auto"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}

                          <div className="flex justify-end pl-0 sm:pl-9 mt-2">
                            <div className="flex gap-2 w-full sm:w-auto justify-end">
                              <button 
                                onClick={() => setEditingTeamId(null)} 
                                className="px-4 py-2 text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors flex items-center gap-2"
                              >
                                <X className="w-4 h-4" /> Cancel
                              </button>
                              <button 
                                onClick={() => handleSaveTeam(team.id)} 
                                disabled={!editTeamName.trim()} 
                                className="px-4 py-2 text-sm font-medium bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 rounded-lg disabled:opacity-50 transition-colors flex items-center gap-2"
                              >
                                <Check className="w-4 h-4" /> Save
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    ) : (
                      <>
                        <td className="p-4 text-neutral-400 dark:text-neutral-500 font-mono text-sm sticky left-0 bg-white dark:bg-[#111111] group-hover:bg-neutral-50 dark:group-hover:bg-neutral-800 z-10">{index + 1}.</td>
                        <td className="p-4 font-semibold text-neutral-900 dark:text-white sticky left-12 bg-white dark:bg-[#111111] group-hover:bg-neutral-50 dark:group-hover:bg-neutral-800 z-10 shadow-[1px_0_0_0_rgba(0,0,0,0.05)] dark:shadow-[1px_0_0_0_rgba(255,255,255,0.05)]">{team.name}</td>
                        <td className="p-4 text-neutral-600 dark:text-neutral-300">{team.leaderName || '—'}</td>
                        <td className="p-4 text-neutral-600 dark:text-neutral-300 max-w-xs truncate" title={team.idea}>{team.idea || '—'}</td>
                        {currentEvent?.teamCustomFields?.map(field => (
                          <td key={field.id} className="p-4 text-neutral-600 dark:text-neutral-300">
                            {team.customFields?.[field.label] || '—'}
                          </td>
                        ))}
                        <td className="p-4 sticky right-0 bg-white dark:bg-[#111111] group-hover:bg-neutral-50 dark:group-hover:bg-neutral-800 z-10 text-right shadow-[-1px_0_0_0_rgba(0,0,0,0.05)] dark:shadow-[-1px_0_0_0_rgba(255,255,255,0.05)]">
                          <div className="flex items-center justify-end gap-2">
                            {activeTab === 'pending' ? (
                              <>
                                <button onClick={() => approveTeam(team.id)} className="text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 p-1.5 rounded-md hover:bg-teal-50 dark:hover:bg-teal-900/30 transition-colors" title="Approve">
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleRejectTeam(team.id, team.name)} className="text-red-500 hover:text-red-600 p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors" title="Reject">
                                  <X className="w-4 h-4" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button onClick={() => startEditTeam(team)} className="text-neutral-400 hover:text-blue-500 dark:hover:text-blue-400 p-1.5 rounded-md hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors" title="Edit">
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDeleteTeam(team.id, team.name)} className="text-neutral-400 hover:text-red-500 dark:hover:text-red-400 p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors" title="Delete">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
                {(activeTab === 'active' ? activeTeams : pendingTeams).length === 0 && (
                  <tr>
                    <td colSpan={5 + (currentEvent?.teamCustomFields?.length || 0)} className="p-8 text-center text-neutral-500 dark:text-neutral-400 text-sm">
                      {activeTab === 'active' ? 'No active teams added yet.' : 'No pending team registrations.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <ConfirmDeleteModal
        isOpen={deleteModalState.isOpen}
        itemName={deleteModalState.itemName}
        onConfirm={deleteModalState.action}
        onCancel={() => setDeleteModalState(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
