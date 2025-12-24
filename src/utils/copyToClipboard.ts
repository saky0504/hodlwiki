/**
 * 클립보드 복사 유틸리티
 */

/**
 * 텍스트를 클립보드에 복사
 * @param text - 복사할 텍스트
 * @returns 복사 성공 여부
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    // Modern clipboard API 사용
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    
    // Fallback: 구식 방법 (IE 지원)
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      return successful;
    } catch (err) {
      document.body.removeChild(textArea);
      return false;
    }
  } catch (err) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('Failed to copy text:', err);
    }
    return false;
  }
}

/**
 * 복사 핸들러 생성 (React 이벤트 핸들러용)
 * @param text - 복사할 텍스트
 * @param onSuccess - 성공 시 콜백 (선택)
 * @param onError - 실패 시 콜백 (선택)
 */
export function createCopyHandler(
  text: string,
  onSuccess?: () => void,
  onError?: (error: Error) => void
) {
  return async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const success = await copyToClipboard(text);
    
    if (success) {
      onSuccess?.();
    } else {
      onError?.(new Error('Failed to copy to clipboard'));
    }
  };
}


