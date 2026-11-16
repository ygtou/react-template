import type { TableColumnsType } from 'antd'
import type { OperLogInfo } from '@/types/system'
import { createFileRoute } from '@tanstack/react-router'
import { App, Form, Input, Modal, Select, Space, Table } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { cleanOperlog, delOperlog, listOperlog } from '@/api/monitor/operlog'
import { AuthButton } from '@/components/AuthButton'
import { confirm } from '@/utils/confirm'

export const Route = createFileRoute('/_auth/system/log/operlog/')({
  component: OperlogPage,
})

interface Query {
  pageNum: number
  pageSize: number
  title?: string
  operName?: string
  businessType?: number
  status?: number
}

const businessTypes = [
  { label: '其它', value: 0 },
  { label: '新增', value: 1 },
  { label: '修改', value: 2 },
  { label: '删除', value: 3 },
  { label: '授权', value: 4 },
  { label: '导出', value: 5 },
  { label: '导入', value: 6 },
  { label: '强退', value: 7 },
  { label: '生成代码', value: 8 },
  { label: '清空数据', value: 9 },
]

export function OperlogPage() {
  const { message, modal } = App.useApp()
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<OperLogInfo[]>([])
  const [total, setTotal] = useState(0)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [query, setQuery] = useState<Query>({ pageNum: 1, pageSize: 10 })
  const [detail, setDetail] = useState<OperLogInfo>()

  async function loadList(next = query) {
    setLoading(true)
    try {
      const res = await listOperlog({ ...next })
      setRows(res?.rows ?? [])
      setTotal(res?.total ?? 0)
    }
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadList()
  }, [])

  async function onDelete(row?: OperLogInfo) {
    const ids = row ? String(row.operId) : selectedIds.join(',')
    if (!ids)
      return
    try {
      await confirm(modal, '确认删除选中的操作日志吗？')
    }
    catch {
      return
    }
    await delOperlog(ids)
    message.success('删除成功')
    void loadList()
  }

  async function onClean() {
    try {
      await confirm(modal, '确认清空全部操作日志吗？')
    }
    catch {
      return
    }
    await cleanOperlog()
    message.success('清空成功')
    void loadList()
  }

  const columns: TableColumnsType<OperLogInfo> = useMemo(() => [
    { title: '编号', dataIndex: 'operId', width: 80 },
    { title: '系统模块', dataIndex: 'title' },
    { title: '操作类型', dataIndex: 'businessType', render: value => businessTypes.find(item => item.value === value)?.label ?? value },
    { title: '操作人员', dataIndex: 'operName' },
    { title: '主机', dataIndex: 'operIp' },
    { title: '操作状态', dataIndex: 'status', render: value => (value === 0 ? '成功' : '失败') },
    { title: '操作时间', dataIndex: 'operTime', minWidth: 160 },
    { title: '耗时', dataIndex: 'costTime', render: value => (value != null ? `${value}ms` : '-') },
    {
      title: '操作',
      width: 160,
      render: (_, row) => (
        <Space>
          <AuthButton perm="monitor:operlog:query" type="link" size="small" onClick={() => setDetail(row)}>详细</AuthButton>
          <AuthButton perm="monitor:operlog:remove" type="link" size="small" danger onClick={() => void onDelete(row)}>删除</AuthButton>
        </Space>
      ),
    },
  ], [])

  return (
    <div>
      <Form
        layout="inline"
        style={{ marginBottom: 16, rowGap: 12 }}
        onFinish={() => {
          const next = { ...query, pageNum: 1 }
          setQuery(next)
          void loadList(next)
        }}
      >
        <Form.Item label="系统模块">
          <Input allowClear value={query.title} onChange={e => setQuery({ ...query, title: e.target.value })} />
        </Form.Item>
        <Form.Item label="操作人员">
          <Input allowClear value={query.operName} onChange={e => setQuery({ ...query, operName: e.target.value })} />
        </Form.Item>
        <Form.Item label="类型">
          <Select allowClear style={{ width: 140 }} options={businessTypes} value={query.businessType} onChange={value => setQuery({ ...query, businessType: value })} />
        </Form.Item>
        <Form.Item label="状态">
          <Select
            allowClear
            style={{ width: 140 }}
            options={[{ label: '成功', value: 0 }, { label: '失败', value: 1 }]}
            value={query.status}
            onChange={value => setQuery({ ...query, status: value })}
          />
        </Form.Item>
        <Form.Item>
          <Space>
            <AuthButton perm="monitor:operlog:query" type="primary" htmlType="submit">搜索</AuthButton>
            <AuthButton
              perm="monitor:operlog:query"
              onClick={() => {
                const next: Query = { pageNum: 1, pageSize: query.pageSize }
                setQuery(next)
                void loadList(next)
              }}
            >
              重置
            </AuthButton>
            <AuthButton perm="monitor:operlog:remove" danger disabled={!selectedIds.length} onClick={() => void onDelete()}>删除</AuthButton>
            <AuthButton perm="monitor:operlog:remove" danger onClick={() => void onClean()}>清空</AuthButton>
          </Space>
        </Form.Item>
      </Form>

      <Table
        rowKey="operId"
        loading={loading}
        columns={columns}
        dataSource={rows}
        rowSelection={{
          selectedRowKeys: selectedIds,
          onChange: keys => setSelectedIds(keys.map(Number)),
        }}
        pagination={{
          current: query.pageNum,
          pageSize: query.pageSize,
          total,
          showSizeChanger: true,
          showTotal: t => `共 ${t} 条`,
          onChange: (page, pageSize) => {
            const next = { ...query, pageNum: page, pageSize }
            setQuery(next)
            void loadList(next)
          },
        }}
      />

      <Modal title="操作日志详细" open={Boolean(detail)} onCancel={() => setDetail(undefined)} footer={null} width={720}>
        {detail && (
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {JSON.stringify(detail, null, 2)}
          </pre>
        )}
      </Modal>
    </div>
  )
}
