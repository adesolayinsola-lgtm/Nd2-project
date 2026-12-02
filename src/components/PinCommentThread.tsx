import React, { useState, useEffect } from 'react';
import { X, Check, Edit3, Trash2, Send, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';
import { Annotation, User, Role, ResolutionStatus, PinCategory, PinPriority } from '../server/types';

interface PinCommentThreadProps {
  pin?: Annotation;
  annotation?: Annotation;
  currentUser: User;
  currentRole: Role;
  onClose?: () => void;
  onUpdateStatus?: (status: ResolutionStatus) => void;
  onToggleResolve?: (status: ResolutionStatus) => void;
  onAddComment: (message: string) => void;
  onEditPin?: (data: { message?: string; category?: PinCategory; priority?: PinPriority; coord_x?: number; coord_y?: number }) => void;
  onDelete: () => void;
  theme?: 'light' | 'dark';
  defaultEditMode?: boolean;
}

export const PinCommentThread: React.FC<PinCommentThreadProps> = ({
  pin,
  annotation,
  currentUser,
  currentRole,
  onClose,
  onUpdateStatus,
  onToggleResolve,
  onAddComment,
  onEditPin,
  onDelete,
  theme = 'light',
  defaultEditMode = false,
}) => {
  const targetAnnotation = pin || annotation;
  const [replyText, setReplyText] = useState('');
  const [isEditingNote, setIsEditingNote] = useState(defaultEditMode);
  const commentsList = targetAnnotation?.comments || [];
  const [editedMessage, setEditedMessage] = useState(commentsList[0]?.message || '');
  const [editedCategory, setEditedCategory] = useState<PinCategory>(targetAnnotation?.category || 'visual');
  const [editedPriority, setEditedPriority] = useState<PinPriority>(targetAnnotation?.priority || 'medium');

  useEffect(() => {
    if (targetAnnotation) {
      setEditedMessage(targetAnnotation.comments?.[0]?.message || '');
      setEditedCategory(targetAnnotation.category || 'visual');
      setEditedPriority(targetAnnotation.priority || 'medium');
    }
  }, [
    targetAnnotation?.id, 
    targetAnnotation?.comments?.[0]?.message, 
    targetAnnotation?.category, 
    targetAnnotation?.priority,
  ]);

  if (!targetAnnotation) return null;

  const isDark = theme === 'dark';
  const status = targetAnnotation.resolution_status;
  const initialComment = commentsList[0];
  const replies = commentsList.slice(1);

  const handleStatusChange = (newStatus: ResolutionStatus) => {
    if (onUpdateStatus) onUpdateStatus(newStatus);
    else if (onToggleResolve) onToggleResolve(newStatus);
  };

  const handleSubmitReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    onAddComment(replyText.trim());
    setReplyText('');
  };

  const handleSaveEdit = () => {
    if (!editedMessage.trim()) return;
    if (onEditPin) {
      onEditPin({
        message: editedMessage.trim(),
        category: editedCategory,
        priority: editedPriority,
      });
    }
    setIsEditingNote(false);
  };

  return (
    /* Liquid Glass Pushpin Thread Window */
    <div 
      data-pin-comment-thread="true"
      className={`rounded-3xl shadow-2xl overflow-hidden w-full flex flex-col transition-all border ${
        isDark ? 'liquid-glass-dark border-white/10 text-[#f7f2eb]' : 'liquid-glass border-stone-200/80 text-[#1c1611]'
      }`}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      {/* Header: Gray-Brown Spec with Liquid Reflection */}
      <div className="p-3.5 border-b border-black/10 dark:border-white/10 bg-[#3e3832]/85 text-[#f7f5f2] backdrop-blur-md flex items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-heading font-black text-white shadow-xs ${
              status === 'resolved'
                ? 'bg-emerald-600'
                : status === 'in_progress'
                ? 'bg-orange-600'
                : 'bg-rose-600'
            }`}
          >
            #{targetAnnotation.pin_number}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-heading font-bold text-white">
                {targetAnnotation.created_by}
              </span>
              <span className="text-[10px] font-mono text-stone-300 opacity-90 font-bold">
                ({targetAnnotation.coord_x}%, {targetAnnotation.coord_y}%)
              </span>
            </div>
            <span className="text-[9px] opacity-75 block font-mono text-stone-300">
              {new Date(targetAnnotation.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })} at {new Date(targetAnnotation.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Re-edit Pin Button */}
          {onEditPin && !isEditingNote && (
            <button
              onClick={() => {
                setEditedMessage(initialComment?.message || '');
                setEditedCategory(targetAnnotation.category);
                setEditedPriority(targetAnnotation.priority);
                setIsEditingNote(true);
              }}
              className="p-1.5 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-amber-300 hover:text-white transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title="Edit revision request"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}

          {/* Delete Pin Button */}
          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-300 hover:text-rose-100 transition-colors cursor-pointer"
            title="Delete revision"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
              title="Close thread"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Status Controller (Resolution State) */}
      <div className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 text-xs ${
        isDark ? 'border-white/5 bg-black/20' : 'border-black/5 bg-white/30'
      }`}>
        <span className="text-[10px] font-heading font-bold opacity-80 uppercase tracking-wider">
          Review Status:
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleStatusChange('unresolved')}
            className={`py-1 px-1.5 text-[10px] font-heading font-bold transition-all flex items-center gap-1 cursor-pointer ${
              status === 'unresolved'
                ? 'text-rose-500 font-extrabold'
                : 'text-stone-400 hover:text-stone-200 opacity-60 hover:opacity-100'
            }`}
          >
            <AlertCircle className="w-3 h-3" />
            <span>Open</span>
          </button>
          <button
            onClick={() => handleStatusChange('in_progress')}
            className={`py-1 px-1.5 text-[10px] font-heading font-bold transition-all flex items-center gap-1 cursor-pointer ${
              status === 'in_progress'
                ? 'text-orange-500 font-extrabold'
                : 'text-stone-400 hover:text-stone-200 opacity-60 hover:opacity-100'
            }`}
          >
            <Clock className="w-3 h-3" />
            <span>Fixing</span>
          </button>
          <button
            onClick={() => handleStatusChange('resolved')}
            className={`py-1 px-1.5 text-[10px] font-heading font-bold transition-all flex items-center gap-1 cursor-pointer ${
              status === 'resolved'
                ? 'text-emerald-500 font-extrabold'
                : 'text-stone-400 hover:text-stone-200 opacity-60 hover:opacity-100'
            }`}
          >
            <CheckCircle2 className="w-3 h-3" />
            <span>Resolved</span>
          </button>
        </div>
      </div>

      {/* Re-edit Active Pin Form */}
      {isEditingNote && (
        <div className="p-3.5 bg-amber-500/15 border-b border-amber-500/30 space-y-3 animate-in fade-in">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-heading font-black text-[#f97316] flex items-center gap-1.5">
              <span>Editing Revision #{targetAnnotation.pin_number}</span>
            </span>
            <button
              onClick={() => setIsEditingNote(false)}
              className="p-1 text-stone-400 hover:text-stone-200 font-mono text-xs"
              title="Close editing"
            >
              [&times;]
            </button>
          </div>

          <div>
            <label className="block text-[10px] font-mono font-bold uppercase tracking-wider opacity-70 mb-1">
              Revision Request / Feedback
            </label>
            <textarea
              rows={3}
              value={editedMessage}
              onChange={(e) => setEditedMessage(e.target.value)}
              placeholder="State exactly what needs to be changed..."
              className={`w-full p-2.5 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                isDark ? 'bg-black/50 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
              }`}
            />
          </div>

          {/* Category & Priority Selectors */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-mono font-bold uppercase tracking-wider opacity-70 mb-1">
                Category
              </label>
              <select
                value={editedCategory}
                onChange={(e) => setEditedCategory(e.target.value as PinCategory)}
                className={`w-full rounded-lg p-1.5 text-[11px] font-bold border ${
                  isDark ? 'bg-[#0f0c08] border-stone-800 text-stone-200' : 'bg-white border-stone-200 text-stone-800'
                }`}
              >
                <option value="visual">Artwork</option>
                <option value="copy">Typography / Copy</option>
                <option value="layout">Layout / Clearspace</option>
                <option value="color">Color / Swatch</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-bold uppercase tracking-wider opacity-70 mb-1">
                Priority
              </label>
              <select
                value={editedPriority}
                onChange={(e) => setEditedPriority(e.target.value as PinPriority)}
                className={`w-full rounded-lg p-1.5 text-[11px] font-bold border ${
                  isDark ? 'bg-[#0f0c08] border-stone-800 text-stone-200' : 'bg-white border-stone-200 text-stone-800'
                }`}
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
                <option value="urgent">Urgent / Blocker</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditingNote(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold opacity-75 hover:opacity-100 flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              className="px-4 py-1.5 rounded-lg text-xs font-heading font-bold text-white bg-[#f97316] hover:bg-[#ea580c] shadow-xs flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      )}

      {/* Comments List: Liquid Glass Cards */}
      <div className="p-3.5 space-y-2.5 max-h-60 overflow-y-auto text-xs">
        {/* Initial Comment */}
        {initialComment && (
          <div className={`p-3 rounded-2xl border space-y-1 group relative ${
            isDark ? 'liquid-glass-card-dark' : 'liquid-glass-card'
          }`}>
            <div className="flex items-center justify-between">
              <span className="font-heading font-bold text-[11px]">
                {initialComment.author_name}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-mono opacity-60">
                  {new Date(initialComment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {onEditPin && !isEditingNote && (
                  <button
                    onClick={() => {
                      setEditedMessage(initialComment.message);
                      setIsEditingNote(true);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-amber-500/20 text-amber-400 hover:text-amber-300 transition-all cursor-pointer"
                    title="Edit original revision note"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs font-medium leading-relaxed">{initialComment.message}</p>
          </div>
        )}

        {/* Thread Replies */}
        {replies.map((reply) => (
          <div 
            key={reply.id}
            className={`p-3 rounded-2xl border space-y-1 ml-2 ${
              isDark ? 'liquid-glass-card-dark' : 'liquid-glass-card'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-heading font-bold text-[11px]">
                {reply.author_name}
              </span>
              <span className="text-[9px] font-mono opacity-60">
                {new Date(reply.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <p className="text-xs font-medium leading-relaxed">{reply.message}</p>
          </div>
        ))}
      </div>

      {/* Reply Input Form */}
      <form 
        onSubmit={handleSubmitReply} 
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className={`p-3 border-t flex items-center gap-2 ${
          isDark ? 'border-white/10 bg-black/30' : 'border-black/5 bg-white/40'
        }`}
      >
        <input
          type="text"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          placeholder="Reply to revision thread..."
          className={`flex-1 px-3 py-1.5 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] select-text ${
            isDark
              ? 'bg-[#181109] border-stone-800 text-stone-100 placeholder-[#a89584]'
              : 'bg-white/80 border-stone-200 text-stone-900 placeholder-[#94a3b8]'
          }`}
        />
        <button
          type="submit"
          disabled={!replyText.trim()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="px-3 py-1.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-50 text-white font-heading font-bold text-xs shadow-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer shrink-0"
          title="Send reply"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Reply</span>
        </button>
        <button
          type="button"
          onClick={onDelete}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="px-2.5 py-1.5 rounded-xl text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 transition-colors font-mono font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
          title="Delete revision"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Delete</span>
        </button>
      </form>
    </div>
  );
};
