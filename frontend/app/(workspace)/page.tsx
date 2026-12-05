import { Classes } from "@/components/classes";
import { getClassrooms } from "@/lib/data";

export default async function ClassesPage() {
  return <Classes classrooms={await getClassrooms()} />;
}
