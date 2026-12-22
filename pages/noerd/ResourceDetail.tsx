import NoerdDetail from '../../components/detail/NoerdDetail'
import type { DetailData } from '../../components/detail/types'

export default function ResourceDetail({ detail }: { detail: DetailData }) {
    return <NoerdDetail detail={detail} />

    /*
     Options of <NoerdDetail>: empty = the standard (YAML title, tabs with
     their fields, Delete/Save). Each prop overrides its own part and gets
     { form, detail, page } — form.values, form.save(), form.destroy().

    <NoerdDetail
        detail={detail}
        header={…}                                       (replaces the YAML title)
        actions={({ form }) => …}                        (extra buttons after the YAML actions)
        panels={{ 2: ({ form }) => … }}                  (markup below the fields of tab 2)
        footer={({ form }) => …}                         (replaces Delete/Save)
    >
        <p>…</p>                                         (children: below the tabs)
    </NoerdDetail>
    */
}
