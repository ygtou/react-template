import type { App } from 'antd'

type ModalApi = ReturnType<typeof App.useApp>['modal']

export function confirm(modal: ModalApi, content: string, title = '提示') {
  return new Promise<void>((resolve, reject) => {
    modal.confirm({
      title,
      content,
      onOk: () => resolve(),
      onCancel: () => reject(new Error('cancel')),
    })
  })
}
