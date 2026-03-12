import { useState, useRef } from 'react'
import { Upload, FileText, X } from 'lucide-react'
import type { AnalysisResult } from '../types'

interface BatchUploaderProps {
  onAnalyze: (urls: string[]) => Promise<void>
  onResults?: (results: AnalysisResult[]) => void
}

export default function BatchUploader({ onAnalyze }: BatchUploaderProps) {
  const [file, setFile] = useState<File | null>(null)
  const [urls, setUrls] = useState<string[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      parseFile(selectedFile)
    }
  }

  const parseFile = async (file: File) => {
    try {
      const text = await file.text()
      const lines = text
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && (line.startsWith('http://') || line.startsWith('https://')))
      setUrls(lines)
    } catch (error) {
      console.error('Error parsing file:', error)
      setUrls([])
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile && droppedFile.type === 'text/csv') {
      setFile(droppedFile)
      parseFile(droppedFile)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleRemove = () => {
    setFile(null)
    setUrls([])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async () => {
    if (urls.length === 0) return
    setIsProcessing(true)
    try {
      await onAnalyze(urls)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="glass-card">
      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Bulk URL Analysis</h3>
      <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
        Upload a CSV file with one URL per line. URLs should start with http:// or https://
      </p>

      {!file ? (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          className="border-2 border-dashed border-neutral-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors"
        >
          <Upload className="w-12 h-12 mx-auto text-neutral-400 dark:text-neutral-500 mb-4" />
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-2">
            Drag and drop a CSV file here, or click to browse
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileSelect}
            className="hidden"
            id="batch-upload"
          />
          <label
            htmlFor="batch-upload"
            className="btn btn-primary inline-block cursor-pointer"
          >
            Select File
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-neutral-50 dark:bg-neutral-800/50 rounded-lg">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              <div>
                <p className="text-sm font-medium text-neutral-900 dark:text-white">{file.name}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{urls.length} URLs found</p>
              </div>
            </div>
            <button
              onClick={handleRemove}
              className="p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
              aria-label="Remove file"
            >
              <X className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
            </button>
          </div>

          <button
            onClick={handleSubmit}
            disabled={isProcessing || urls.length === 0}
            className="btn btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? `Processing ${urls.length} URLs...` : `Analyze ${urls.length} URLs`}
          </button>
        </div>
      )}
    </div>
  )
}

