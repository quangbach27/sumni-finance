package apps

import (
	"errors"

	"backend/internal/authorization/domain"
	"backend/internal/shared"
)

// The default policies are the baseline every user gets from their role. Anything
// beyond it is given per user through an AccessGrant. They are configuration, not
// domain logic, so they live here and are built with the validated domain constructors.

// administratorAccess allows every action on every resource.
func administratorAccess() (domain.Policy, error) {
	return allResourcesPolicy("AdministratorAccess", shared.AllActions()...)
}

// readOnlyAccess allows read on every resource, including ones added later. A
// resource that some roles must not see has to be excluded here. Access grants are
// readable so members can see who may write where; changing them stays admin-only.
func readOnlyAccess() (domain.Policy, error) {
	return allResourcesPolicy("ReadOnlyAccess", shared.ActionRead)
}

// allResourcesPolicy allows the actions on every resource.
func allResourcesPolicy(name string, actions ...shared.Action) (domain.Policy, error) {
	var errs []error

	resources := shared.AllResources()
	rules := make([]domain.Rule, 0, len(resources))
	for _, resource := range resources {
		rule, err := domain.NewRule(resource, actions...)
		if err != nil {
			errs = append(errs, err)
			continue
		}

		rules = append(rules, rule)
	}

	if err := errors.Join(errs...); err != nil {
		return domain.Policy{}, err
	}

	return domain.NewPolicy(name, rules...)
}

// defaultRolePolicies maps each role to its baseline policies.
func defaultRolePolicies() (map[shared.Role][]domain.Policy, error) {
	admin, err := administratorAccess()
	if err != nil {
		return nil, err
	}

	readOnly, err := readOnlyAccess()
	if err != nil {
		return nil, err
	}

	return map[shared.Role][]domain.Policy{
		shared.RoleOfficeAdmin:      {admin},
		shared.RoleOfficeAccountant: {readOnly},
		shared.RoleOfficeViewer:     {readOnly},
	}, nil
}
