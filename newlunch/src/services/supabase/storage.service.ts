// Read-only Storage Service (uploads disabled)

export const storageService = {
  async uploadProductMedia(_file: File, _productId: string): Promise<string> {
    throw new Error('Read-only mode: file uploads are disabled.')
  },

  async uploadProductIcon(_file: File, _productId: string): Promise<string> {
    throw new Error('Read-only mode: file uploads are disabled.')
  },

  async uploadAvatar(_file: File, _userId: string): Promise<string> {
    throw new Error('Read-only mode: file uploads are disabled.')
  },
}
