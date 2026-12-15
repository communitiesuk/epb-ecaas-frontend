import type { SchemaMassDistributionClass } from "~/schema/generated";

const classMap: Record<ConciseMassDistributionClass, SchemaMassDistributionClass> = {
	D: "D: Mass equally distributed",
	E: "E: Mass concentrated at external side",
	I: "I: Mass concentrated at internal side",
	IE: "IE: Mass divided over internal and external side",
	M: "M: Mass concentrated inside",
};

export function fullMassDistributionClass(massDistributionClass: ConciseMassDistributionClass): SchemaMassDistributionClass {
	return classMap[massDistributionClass];
}
