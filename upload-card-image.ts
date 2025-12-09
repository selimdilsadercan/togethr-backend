import { api } from "encore.dev/api"
import { supabase } from "./supabase"

export interface UploadCardImageRequest {
  cardId: string
  imageBlob: ArrayBuffer
}

export interface UploadCardImageResponse {
  success: boolean
  imageUrl?: string
  error?: string
}

export const uploadCardImage = api(
  { method: "POST", path: "/upload-card-image", expose: true },
  async ({ cardId, imageBlob }: UploadCardImageRequest): Promise<UploadCardImageResponse> => {
    try {
      const fileName = `card-${cardId}-${Date.now()}.jpg`
      const filePath = `card-images/${fileName}`

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('card-images')
        .upload(filePath, imageBlob, {
          contentType: 'image/jpeg',
          upsert: true
        })

      if (uploadError) {
        return { success: false, error: uploadError.message }
      }

      const { data: publicUrlData } = supabase.storage
        .from('card-images')
        .getPublicUrl(filePath)

      return {
        success: true,
        imageUrl: publicUrlData.publicUrl
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }
    }
  }
)