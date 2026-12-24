import {useState} from "react";
import {router} from "expo-router";
import {RegionForm} from "../components/RegionForm";
import {FormScreen} from "../components/ui/FormScreen";
import {getRegion, setRegion} from "../config/region";
import {useMessages} from "../i18n";

/** Changer de région depuis Paramètres. */
export default function RegionScreen() {
    const t = useMessages();
    const [value, setValue] = useState(getRegion() ?? "");

    return (
        <FormScreen title={t.region.title} subtitle={t.region.subtitle}>
            <RegionForm
                value={value}
                onChange={setValue}
                submitLabel={t.region.save}
                onSubmit={(region) => {
                    setRegion(region);
                    if (router.canGoBack()) router.back();
                    else router.replace("/settings");
                }}
            />
        </FormScreen>
    );
}
