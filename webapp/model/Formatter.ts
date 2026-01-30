import DateFormat from "sap/ui/core/format/DateFormat";

class Formatter {
    public formatDate(date: string) {
        const instance = DateFormat.getDateTimeInstance({
            pattern: "dd/MM/yyy",
        });

        return instance.format(new Date(date));
    }
}

export default new Formatter();
