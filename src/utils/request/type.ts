export const ResultEnum = {
  // 0和200当做成功都很普遍，这里直接兼容两者（PS：0和200通常都不会当做错误码，但是有的接口会返回0，有的接口会返回200）
  Success0: 0, // 成功
  Success200: 200, // 成功
  Error: 400, // 错误
  Unauthorized: 401, // 未授权
  Forbidden: 403, // 禁止访问（原为forbidden）
  NotFound: 404, // 未找到（原为notFound）
  MethodNotAllowed: 405, // 方法不允许（原为methodNotAllowed）
  RequestTimeout: 408, // 请求超时（原为requestTimeout）
  InternalServerError: 500, // 服务器错误（原为internalServerError）
  NotImplemented: 501, // 未实现（原为notImplemented）
  BadGateway: 502, // 网关错误（原为badGateway）
  ServiceUnavailable: 503, // 服务不可用（原为serviceUnavailable）
  GatewayTimeout: 504, // 网关超时（原为gatewayTimeout）
  HttpVersionNotSupported: 505, // HTTP版本不支持（原为httpVersionNotSupported）
} as const

// 自定义 API 错误类
export class ApiError extends Error {
  code: number
  data?: unknown

  constructor(message: string, code: number, data?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.data = data
  }
}

// API 响应结构类型
export interface ApiResponse<T = unknown> {
  code: number
  msg?: string
  data?: T
  success?: boolean
  total?: number
  more?: boolean
  rows?: unknown[]
}

export interface RequestMeta {
  /** 是否返回完整业务包（默认只返回 data） */
  originalRes?: boolean
  /** 是否不携带 token */
  ignoreAuth?: boolean
  /** 是否不打印失败提示 */
  hideNotify?: boolean
  /** 是否直接返回 AxiosResponse */
  rawResponse?: boolean
  /**
   * 返回值类型
   * @default json
   */
  resType?: 'json' | 'blob' | 'text'
}

export interface RequestConfig {
  params?: Record<string, unknown>
  headers?: Record<string, string>
  meta?: RequestMeta
  timeout?: number
}

export const ContentTypeEnum = {
  JSON: 'application/json;charset=UTF-8',
  FORM_URLENCODED: 'application/x-www-form-urlencoded;charset=UTF-8',
  FORM_DATA: 'multipart/form-data;charset=UTF-8',
} as const

/**
 * 根据状态码，生成对应的错误信息
 * @param {number|string} status 状态码
 * @returns {string} 错误信息
 */
export function ShowMessage(status: number | string): string {
  switch (status) {
    case 400:
      return '请求错误(400)'
    case 401:
      return '未授权，请重新登录(401)'
    case 403:
      return '拒绝访问(403)'
    case 404:
      return '请求出错(404)'
    case 408:
      return '请求超时(408)'
    case 500:
      return '服务器错误(500)'
    case 501:
      return '服务未实现(501)'
    case 502:
      return '网络错误(502)'
    case 503:
      return '服务不可用(503)'
    case 504:
      return '网络超时(504)'
    case 505:
      return 'HTTP版本不受支持(505)'
    default:
      return `连接出错(${status})!`
  }
}
