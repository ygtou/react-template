import type { TableColumnsType } from 'antd'
import type { DictDataInfo, DictTypeInfo } from '@/types/system'
import { createFileRoute } from '@tanstack/react-router'
import { App, Form, Input, InputNumber, Modal, Radio, Space, Table, Typography } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { addDictData, delDictData, getDictData, getDictType, listDictData, updateDictData } from '@/api/system/dict'
import { AuthButton } from '@/components/AuthButton'
import { useDictItem } from '@/hooks/useDict'
import { router } from '@/router'
import { confirm } from '@/utils/confirm'

export const Route = createFileRoute('/_auth/system/dict-data/index/$dictId')({
  component: DictDataRoute,
})

function DictDataRoute() {
  const { dictId } = Route.useParams()
  return <DictDataPage dictId={Number(dictId)} />
}

interface Query {
  pageNum: number
  pageSize: number
  dictLabel?: string
  status?: string
  dictType?: string
}

export function DictDataPage({ dictId }: { dictId: number }) {
  const { message, modal } = App.useApp()
  const statusDict = useDictItem('sys_normal_disable')
  const [dictType, setDictType] = useState<DictTypeInfo>()
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<DictDataInfo[]>([])
  const [total, setTotal] = useState(0)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [query, setQuery] = useState<Query>({ pageNum: 1, pageSize: 10 })
  const [open, setOpen] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [form] = Form.useForm<Partial<DictDataInfo>>()

  async function loadList(type: string, next = query) {
    setLoading(true)
    try {
      const res = await listDictData({ ...next, dictType: type })
      setRows(res?.rows ?? [])
      setTotal(res?.total ?? 0)
    }
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void (async () => {
      const info = await getDictType(dictId)
      setDictType(info)
      const next = { ...query, dictType: info.dictType }
      setQuery(next)
      if (info.dictType)
        await loadList(info.dictType, next)
    })()
  }, [dictId])

  async function openCreate() {
    form.resetFields()
    form.setFieldsValue({ dictType: dictType?.dictType, dictSort: 1, status: '0', listClass: 'default', isDefault: 'N' })
    setIsEdit(false)
    setOpen(true)
  }

  async function openEdit(row: DictDataInfo) {
    form.resetFields()
    form.setFieldsValue(await getDictData(row.dictCode))
    setIsEdit(true)
    setOpen(true)
  }

  async function submit() {
    const values = await form.validateFields()
    if (isEdit) {
      await updateDictData(values)
      message.success('修改成功')
    }
    else {
      await addDictData(values)
      message.success('新增成功')
    }
    setOpen(false)
    if (dictType?.dictType)
      void loadList(dictType.dictType)
  }

  async function onDelete(row?: DictDataInfo) {
    const ids = row ? String(row.dictCode) : selectedIds.join(',')
    if (!ids)
      return
    try {
      await confirm(modal, '确认删除选中的字典数据吗？')
    }
    catch {
      return
    }
    await delDictData(ids)
    message.success('删除成功')
    if (dictType?.dictType)
      void loadList(dictType.dictType)
  }

  const columns: TableColumnsType<DictDataInfo> = useMemo(() => [
    { title: '编号', dataIndex: 'dictCode', width: 80 },
    { title: '字典标签', dataIndex: 'dictLabel' },
    { title: '字典键值', dataIndex: 'dictValue' },
    { title: '排序', dataIndex: 'dictSort', width: 80 },
    { title: '状态', dataIndex: 'status', width: 80, render: value => statusDict.valueToLabel[value] ?? value },
    { title: '备注', dataIndex: 'remark' },
    { title: '创建时间', dataIndex: 'createTime', minWidth: 160 },
    {
      title: '操作',
      width: 160,
      render: (_, row) => (
        <Space>
          <AuthButton perm="system:dict:edit" type="link" size="small" onClick={() => void openEdit(row)}>修改</AuthButton>
          <AuthButton perm="system:dict:remove" type="link" size="small" danger onClick={() => void onDelete(row)}>删除</AuthButton>
        </Space>
      ),
    },
  ], [statusDict])

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <AuthButton perm="system:dict:list" onClick={() => void router.navigate({ to: '/system/dict' })}>返回</AuthButton>
        <Typography.Text>
          字典类型：
          {dictType?.dictName}
          （
          {dictType?.dictType}
          ）
        </Typography.Text>
      </Space>
      <Form
        layout="inline"
        style={{ marginBottom: 16, rowGap: 12 }}
        onFinish={() => dictType?.dictType && void loadList(dictType.dictType, { ...query, pageNum: 1 })}
      >
        <Form.Item label="字典标签">
          <Input allowClear value={query.dictLabel} onChange={e => setQuery({ ...query, dictLabel: e.target.value })} />
        </Form.Item>
        <Form.Item label="状态">
          <Radio.Group
            value={query.status}
            options={[{ label: '全部', value: '' }, ...statusDict.list]}
            onChange={e => setQuery({ ...query, status: e.target.value || undefined })}
          />
        </Form.Item>
        <Form.Item>
          <Space>
            <AuthButton perm="system:dict:list" type="primary" htmlType="submit">搜索</AuthButton>
            <AuthButton perm="system:dict:add" type="primary" onClick={() => void openCreate()}>新增</AuthButton>
            <AuthButton perm="system:dict:remove" danger disabled={!selectedIds.length} onClick={() => void onDelete()}>删除</AuthButton>
          </Space>
        </Form.Item>
      </Form>

      <Table
        rowKey="dictCode"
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
            if (dictType?.dictType)
              void loadList(dictType.dictType, next)
          },
        }}
      />

      <Modal title={isEdit ? '修改字典数据' : '新增字典数据'} open={open} onCancel={() => setOpen(false)} onOk={() => void submit()} destroyOnHidden>
        <Form form={form} labelCol={{ span: 5 }} style={{ marginTop: 16 }}>
          <Form.Item name="dictCode" hidden><Input /></Form.Item>
          <Form.Item name="dictType" label="字典类型"><Input disabled /></Form.Item>
          <Form.Item name="dictLabel" label="字典标签" rules={[{ required: true, message: '请输入字典标签' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="dictValue" label="字典键值" rules={[{ required: true, message: '请输入字典键值' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="dictSort" label="显示排序">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Radio.Group options={statusDict.list} />
          </Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
