'use client'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import {
  Bold,
  Code,
  CodeSquare,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Quote,
} from 'lucide-react'
import { uploadMediaFile } from '@/lib/upload-client'

const tools = [
  {
    action: (e: any) => e.chain().focus().toggleBold().run(),
    icon: Bold,
    title: 'Bold',
    active: (e: any) => e.isActive('bold'),
  },
  {
    action: (e: any) => e.chain().focus().toggleItalic().run(),
    icon: Italic,
    title: 'Italic',
    active: (e: any) => e.isActive('italic'),
  },
  {
    action: (e: any) => e.chain().focus().toggleCode().run(),
    icon: Code,
    title: 'Inline Code',
    active: (e: any) => e.isActive('code'),
  },
  {
    action: (e: any) => e.chain().focus().toggleHeading({ level: 2 }).run(),
    icon: Heading2,
    title: 'Heading 2',
    active: (e: any) => e.isActive('heading', { level: 2 }),
  },
  {
    action: (e: any) => e.chain().focus().toggleHeading({ level: 3 }).run(),
    icon: Heading3,
    title: 'Heading 3',
    active: (e: any) => e.isActive('heading', { level: 3 }),
  },
  {
    action: (e: any) => e.chain().focus().toggleBulletList().run(),
    icon: List,
    title: 'Bullet List',
    active: (e: any) => e.isActive('bulletList'),
  },
  {
    action: (e: any) => e.chain().focus().toggleOrderedList().run(),
    icon: ListOrdered,
    title: 'Ordered List',
    active: (e: any) => e.isActive('orderedList'),
  },
  {
    action: (e: any) => e.chain().focus().toggleBlockquote().run(),
    icon: Quote,
    title: 'Blockquote',
    active: (e: any) => e.isActive('blockquote'),
  },
  {
    action: (e: any) => e.chain().focus().toggleCodeBlock().run(),
    icon: CodeSquare,
    title: 'Code Block',
    active: (e: any) => e.isActive('codeBlock'),
  },
]

export default function RichEditor({
  content,
  onChange,
}: {
  content: string
  onChange: (c: string) => void
}) {
  const [uploadingImg, setUploadingImg] = useState(false)
  const imgInputRef = useRef<HTMLInputElement>(null)

  const editor = useEditor({
    extensions: [StarterKit, Link.configure({ openOnClick: false }), Image],
    content,
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class:
          'prose-content outline-none min-h-[300px] px-5 py-4 text-sm leading-relaxed',
      },
    },
  })

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content)
    }
  }, [content, editor])

  const addImage = () => {
    imgInputRef.current?.click()
  }

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !editor) return

    setUploadingImg(true)
    try {
      const url = await uploadMediaFile(file, 'blog')
      editor.chain().focus().setImage({ src: url }).run()
      toast.success('Görsel eklendi')
    } catch (err: any) {
      toast.error(err?.message || 'Görsel yüklenemedi')
    }
    setUploadingImg(false)
  }

  const addLink = () => {
    const url = prompt('Link URL (https://...):')
    if (url && /^(https?:\/\/|mailto:)/i.test(url.trim()) && editor) {
      editor.chain().focus().setLink({ href: url.trim() }).run()
    }
  }

  return (
    <div className="rounded-lg border border-rule-strong bg-card overflow-hidden">
      <div className="flex flex-wrap gap-1 p-2 border-b border-rule bg-elevated/60">
        {tools.map((tool) => {
          const Icon = tool.icon
          const isActive = editor && tool.active(editor)
          return (
            <button
              key={tool.title}
              type="button"
              title={tool.title}
              onClick={() => editor && tool.action(editor)}
              className={`p-2 rounded transition-colors ${
                isActive
                  ? 'bg-accent-soft text-accent'
                  : 'text-ink-secondary hover:text-ink hover:bg-elevated'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          )
        })}
        <input
          ref={imgInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageFile}
        />
        <button
          type="button"
          title="Görsel Yükle"
          disabled={uploadingImg}
          onClick={addImage}
          className="p-2 rounded text-ink-secondary hover:text-ink hover:bg-elevated transition-colors disabled:opacity-50"
        >
          {uploadingImg ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ImageIcon className="w-3.5 h-3.5" />
          )}
        </button>
        <button
          type="button"
          title="Link Ekle"
          onClick={addLink}
          className="p-2 rounded text-ink-secondary hover:text-ink hover:bg-elevated transition-colors"
        >
          <Link2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
