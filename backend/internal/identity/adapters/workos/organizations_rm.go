package workos

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/workos/workos-go/v11"
	"golang.org/x/sync/errgroup"

	portHttp "backend/internal/identity/ports/http"
)

const (
	membershipsPageSize = 100
	// maxConcurrentOrgFetches bounds the parallel GET /organizations/{id} calls.
	maxConcurrentOrgFetches = 5
)

// OrganizationsReadModel reads a user's organizations from WorkOS: the user's
// active memberships, then each membership's organization.
type OrganizationsReadModel struct {
	client *workos.Client
}

var _ portHttp.OrganizationsReadModel = (*OrganizationsReadModel)(nil)

// NewOrganizationsReadModel builds the read model on a WorkOS client authenticated
// with apiKey (the backend-only secret key).
func NewOrganizationsReadModel(apiKey string, opts ...workos.ClientOption) (*OrganizationsReadModel, error) {
	if apiKey == "" {
		return nil, errors.New("workos api key is required")
	}

	return &OrganizationsReadModel{client: workos.NewClient(apiKey, opts...)}, nil
}

func (rm *OrganizationsReadModel) ListOrganizationsByUser(
	ctx context.Context,
	userID string,
) (portHttp.ListOrganizationsResponse, error) {
	orgIDs, err := rm.listActiveOrganizationIDs(ctx, userID)
	if err != nil {
		return portHttp.ListOrganizationsResponse{}, err
	}

	items := make([]portHttp.Organization, len(orgIDs))

	g, gctx := errgroup.WithContext(ctx)
	g.SetLimit(maxConcurrentOrgFetches)
	for i, id := range orgIDs {
		g.Go(func() error {
			org, err := rm.client.Organizations().Get(gctx, id)
			if err != nil {
				return fmt.Errorf("workos get organization %s: %w", id, err)
			}

			item, err := toOrganization(org)
			if err != nil {
				return err
			}

			items[i] = item
			return nil
		})
	}
	if err := g.Wait(); err != nil {
		return portHttp.ListOrganizationsResponse{}, err
	}

	return portHttp.ListOrganizationsResponse{Items: items}, nil
}

// listActiveOrganizationIDs pages through the user's active memberships and returns
// their organization ids in the order WorkOS lists them, without duplicates.
func (rm *OrganizationsReadModel) listActiveOrganizationIDs(ctx context.Context, userID string) ([]string, error) {
	limit := membershipsPageSize
	it := rm.client.OrganizationMembership().List(ctx, &workos.OrganizationMembershipListParams{
		PaginationParams: workos.PaginationParams{Limit: &limit},
		UserID:           &userID,
		Statuses: []workos.UserManagementOrganizationMembershipStatuses{
			workos.OrganizationMembershipCreatedDataStatusActive,
		},
	})

	ids := []string{}
	seen := map[string]struct{}{}
	for it.Next() {
		id := it.Current().OrganizationID
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		ids = append(ids, id)
	}
	if err := it.Err(); err != nil {
		return nil, fmt.Errorf("workos list organization memberships: %w", err)
	}

	return ids, nil
}

func toOrganization(org *workos.Organization) (portHttp.Organization, error) {
	createdAt, err := time.Parse(time.RFC3339, org.CreatedAt)
	if err != nil {
		return portHttp.Organization{}, fmt.Errorf("workos organization %s: parse created_at: %w", org.ID, err)
	}

	updatedAt, err := time.Parse(time.RFC3339, org.UpdatedAt)
	if err != nil {
		return portHttp.Organization{}, fmt.Errorf("workos organization %s: parse updated_at: %w", org.ID, err)
	}

	var externalID *string
	if org.ExternalID != nil && *org.ExternalID != "" {
		externalID = org.ExternalID
	}

	return portHttp.Organization{
		Id:         org.ID,
		Name:       org.Name,
		ExternalId: externalID,
		CreatedAt:  createdAt,
		UpdatedAt:  updatedAt,
	}, nil
}
