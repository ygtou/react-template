import type { TableColumnsType } from 'antd'
import type { LoginLogInfo } from '@/types/system'
import { createFileRoute } from '@tanstack/react-router'
import { App, Form, Input, Select, Space, Table } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { cleanLogininfor, delLogininfor, listLogininfor } from '@/api/monitor/logininfor'
import { AuthButton } from '@/components/AuthButton'
import { confirm } from '@/utils/confirm'

export const Route = createFileRoute('/_auth/system/log/logininfor/')({
  component: LogininforPage,
})

interface Query {
  pageNum: number
  pageSize: number
  userName?: string
  ipaddr?: string
  status?: string
}

export function LogininforPage() {
  const { message, modal } = App.useApp()
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<LoginLogInfo[]>([])
  const [total, setTotal] = useState(0)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [query, setQuery] = useState<Query>({ pageNum: 1, pageSize: 10 })

  async function loadList(next = query) {
    setLoading(true)
    try {
      const res = await listLogininfor({ ...next })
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

  async function onDelete(row?: LoginLogInfo) {
    const ids = row ? String(row.infoId) : selectedIds.join(',')
    if (!ids)
      return
    try {
      await confirm(modal, '确认删除选中的登录日志吗？')
    }
    catch {
      return
    }
    await delLogininfor(ids)
    message.success('删除成功')
    void loadList()
  }

  async function onClean() {
    try {
      await confirm(modal, '确认清空全部登录日志吗？')
    }
    catch {
      return
    }
    await cleanLogininfor()
    message.success('清空成功')
    void loadList()
  }

  const columns: TableColumnsType<LoginLogInfo> = useMemo(() => [
    { title: '编号', dataIndex: 'infoId', width: 80 },
    { title: '用户名称', dataIndex: 'userName' },
    { title: '登录地址', dataIndex: 'ipaddr' },
    { title: '登录地点', dataIndex: 'loginLocation' },
    { title: '浏览器', dataIndex: 'browser' },
    { title: '操作系统', dataIndex: 'os' },
    { title: '登录状态', dataIndex: 'status', render: value => (value === '0' ? '成功' : '失败') },
    { title: '提示消息', dataIndex: 'msg' },
    { title: '登录时间', dataIndex: 'loginTime', minWidth: 160 },
    {
      title: '操作',
      width: 80,
      render: (_, row) => (
        <AuthButton perm="monitor:logininfor:remove" type="link" size="small" danger onClick={() => void onDelete(row)}>删除</AuthButton>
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
        <Form.Item label="用户名称">
          <Input allowClear value={query.userName} onChange={e => setQuery({ ...query, userName: e.target.value })} />
        </Form.Item>
        <Form.Item label="登录地址">
          <Input allowClear value={query.ipaddr} onChange={e => setQuery({ ...query, ipaddr: e.target.value })} />
        </Form.Item>
        <Form.Item label="状态">
          <Select
            allowClear
            style={{ width: 140 }}
            options={[{ label: '成功', value: '0' }, { label: '失败', value: '1' }]}
            value={query.status}
            onChange={value => setQuery({ ...query, status: value })}
          />
        </Form.Item>
        <Form.Item>
          <Space>
            <AuthButton perm="monitor:logininfor:query" type="primary" htmlType="submit">搜索</AuthButton>
            <AuthButton
              perm="monitor:logininfor:query"
              onClick={() => {
                const next: Query = { pageNum: 1, pageSize: query.pageSize }
                setQuery(next)
                void loadList(next)
              }}
            >
              重置
            </AuthButton>
            <AuthButton perm="monitor:logininfor:remove" danger disabled={!selectedIds.length} onClick={() => void onDelete()}>删除</AuthButton>
            <AuthButton perm="monitor:logininfor:remove" danger onClick={() => void onClean()}>清空</AuthButton>
          </Space>
        </Form.Item>
      </Form>

      <Table
        rowKey="infoId"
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
    </div>
  )
}
