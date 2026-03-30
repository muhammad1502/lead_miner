import { useEffect } from 'react'
import { useStore } from '../store/useStore'
import Topbar from '../components/Topbar'
import { ScoreBadge } from '../components/Badges'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState } from 'react'
import { toast } from '../components/Toast'

const STAGES = [
  { id: 'new',       label: 'New',       color: '#3b82f6' },
  { id: 'contacted', label: 'Contacted', color: '#f59e0b' },
  { id: 'meeting',   label: 'Meeting',   color: '#8b5cf6' },
  { id: 'proposal',  label: 'Proposal',  color: '#f97316' },
  { id: 'won',       label: '🏆 Won',    color: '#22c55e' },
  { id: 'lost',      label: 'Lost',      color: '#9ca3af' },
]

function KanbanCard({ lead }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: lead.id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="kanban-card"
    >
      <div className="kanban-card__name">{lead.name}</div>
      <div className="kanban-card__details">
        {lead.category && <div>{lead.category}</div>}
        {lead.phone && <div>📞 {lead.phone}</div>}
        {lead.website && <div style={{color:'var(--amber-700)', fontSize:11}}>🌐 {lead.website}</div>}
      </div>
      <div className="kanban-card__footer">
        <div className="problem-tags" style={{flex:1}}>
          {(lead.signals||[]).slice(0,1).map((s,i) => <span key={i} className="tag tag--red" style={{fontSize:10}}>{s}</span>)}
        </div>
        <ScoreBadge score={lead.score} />
      </div>
    </div>
  )
}

export default function Pipeline() {
  const { leads, fetchLeads, updateLeadStatus } = useStore()
  const [activeId, setActiveId] = useState(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  useEffect(() => { fetchLeads() }, [])

  const byStage = {}
  STAGES.forEach(s => { byStage[s.id] = leads.filter(l => l.status === s.id) })

  const activeCard = activeId ? leads.find(l => l.id === activeId) : null

  async function handleDragEnd({ active, over }) {
    setActiveId(null)
    if (!over || active.id === over.id) return

    // Find which column 'over' belongs to
    const overStage = STAGES.find(s => s.id === over.id) || STAGES.find(s => byStage[s.id].some(l => l.id === over.id))
    if (!overStage) return

    const lead = leads.find(l => l.id === active.id)
    if (lead && lead.status !== overStage.id) {
      await updateLeadStatus(active.id, overStage.id)
      toast('✅', `Moved "${lead.name}" to ${overStage.label}`)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Topbar title="📋 Pipeline" subtitle="Drag leads between stages" />
      <div className="page-content" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={({ active }) => setActiveId(active.id)}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <div className="kanban" style={{ flex: 1, overflowX: 'auto', padding: '4px 0 20px' }}>
            {STAGES.map(stage => (
              <SortableContext
                key={stage.id}
                id={stage.id}
                items={byStage[stage.id].map(l => l.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="kanban-col">
                  <div className="kanban-col__header">
                    <span className="kanban-col__title" style={{ color: stage.color }}>{stage.label}</span>
                    <span className="kanban-col__count">{byStage[stage.id].length}</span>
                  </div>
                  {/* Drop zone target */}
                  <div id={stage.id} style={{ minHeight: 60, flex: 1 }}>
                    {byStage[stage.id].map(lead => (
                      <KanbanCard key={lead.id} lead={lead} />
                    ))}
                    {byStage[stage.id].length === 0 && (
                      <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
                        Drop here
                      </div>
                    )}
                  </div>
                </div>
              </SortableContext>
            ))}
          </div>

          <DragOverlay>
            {activeCard ? (
              <div className="kanban-card dragging">
                <div className="kanban-card__name">{activeCard.name}</div>
                <div className="kanban-card__details" style={{ fontSize: 11 }}>{activeCard.category}</div>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  )
}
